import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { recordContactForMatchingClient } from "@/lib/crm/repository";
import { upsertShopifyCustomer } from "@/lib/shopify-customers";
import { rateLimit, getClientIp, tooManyRequests } from "@/lib/rate-limit";
import { contactSchema, escapeHtml, firstIssue } from "@/lib/validation";
import { renderVisitorConfirmation } from "@/lib/visitor-email";

// Max 5 submissions per IP per 10 minutes
const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const limit = rateLimit(`contact:${getClientIp(req)}`, LIMIT, WINDOW_MS);
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

    const parsed = contactSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    }

    // Raw values: used where real data is required (email recipient, Shopify records)
    const nameRaw = parsed.data.name;
    const emailRaw = parsed.data.email;
    const phoneRaw = parsed.data.phone ?? "";
    const messageRaw = parsed.data.message ?? "";
    const serviceRaw = parsed.data.service ?? "";
    const type = parsed.data.type;

    // Escaped copies: only for interpolating into the HTML email bodies below
    const name = escapeHtml(nameRaw);
    const email = escapeHtml(emailRaw);
    const phone = escapeHtml(phoneRaw);
    const message = escapeHtml(messageRaw);
    const service = escapeHtml(serviceRaw);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const isConsultation = type === "consultation";
    const subjectLabel = isConsultation ? "Consultation Request" : "New Message";
    const clientSubject = isConsultation
      ? `Your JANKS Consultation Request${service ? ` — ${service}` : ""}`
      : "We've received your message — JANKS Tailoring";

    // Notify JANKS team
    await transporter.sendMail({
      from: `"JANKS Website" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFY_EMAIL,
      subject: `${subjectLabel} — ${name}${service ? ` | ${service}` : ""}`,
      html: `
        <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #1c1c1c; color: #FAF9F7; padding: 40px;">
          <div style="border-bottom: 1px solid #BDA055; padding-bottom: 24px; margin-bottom: 24px;">
            <h1 style="font-size: 24px; color: #BDA055; margin: 0 0 4px;">${subjectLabel}</h1>
            <p style="color: #999; font-size: 13px; margin: 0;">JANKS Tailoring — Website Enquiry</p>
          </div>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px 0; color: #999; font-size: 13px; width: 140px;">Name</td><td style="padding: 8px 0; font-size: 14px;">${name}</td></tr>
            <tr><td style="padding: 8px 0; color: #999; font-size: 13px;">Email</td><td style="padding: 8px 0; font-size: 14px;"><a href="mailto:${email}" style="color: #BDA055;">${email}</a></td></tr>
            ${phone ? `<tr><td style="padding: 8px 0; color: #999; font-size: 13px;">Phone</td><td style="padding: 8px 0; font-size: 14px;">${phone}</td></tr>` : ""}
            ${service ? `<tr><td style="padding: 8px 0; color: #999; font-size: 13px;">Service</td><td style="padding: 8px 0; font-size: 14px;">${service}</td></tr>` : ""}
            ${message ? `<tr><td style="padding: 8px 0; color: #999; font-size: 13px; vertical-align: top;">Message</td><td style="padding: 8px 0; font-size: 14px; line-height: 1.6;">${message.replace(/\n/g, "<br/>")}</td></tr>` : ""}
          </table>
          <p style="margin-top: 24px; font-size: 13px; color: #777;">Please respond to this client within 24 hours.</p>
        </div>
      `,
    });

    // Confirm to the visitor. Newsletter signups already use this same send.
    const visitor = renderVisitorConfirmation({
      isConsultation,
      nameHtml: name,
      nameText: nameRaw,
      serviceHtml: service,
      serviceText: serviceRaw,
      messageHtml: message ? message.replace(/\n/g, "<br/>") : "",
      messageText: messageRaw,
    });
    await transporter.sendMail({
      from: `"JANKS Tailoring" <${process.env.SMTP_USER}>`,
      to: emailRaw,
      subject: clientSubject,
      text: visitor.text,
      html: visitor.html,
    });

    // Sync customer to Shopify (best-effort, non-blocking).
    // Uses the raw values so records aren't stored HTML-escaped.
    const [firstName, ...rest] = nameRaw.split(" ");
    const lastName = rest.join(" ") || undefined;

    let shopifySync;
    if (type === "newsletter") {
      shopifySync = await upsertShopifyCustomer({
        email: emailRaw,
        firstName: firstName || undefined,
        lastName,
        tags: "newsletter-subscriber",
        acceptsMarketing: true,
      });
    } else if (type === "consultation") {
      shopifySync = await upsertShopifyCustomer({
        email: emailRaw,
        firstName: firstName || undefined,
        lastName,
        phone: phoneRaw,
        tags: "consultation-request",
        note: serviceRaw ? `Service: ${serviceRaw}` : undefined,
      });
    } else {
      // type === "message"
      shopifySync = await upsertShopifyCustomer({
        email: emailRaw,
        firstName: firstName || undefined,
        lastName,
        phone: phoneRaw,
        tags: "website-enquiry",
        note: messageRaw ? `Message: ${messageRaw.slice(0, 200)}` : undefined,
      });
    }

    if (type !== "newsletter") {
      const lines = [serviceRaw ? `Service: ${serviceRaw}` : "", messageRaw].filter(Boolean);
      try {
        await recordContactForMatchingClient({
          email: emailRaw,
          from: emailRaw,
          subject: isConsultation ? "Consultation request" : "Website message",
          body: lines.join("\n") || "No message text was entered.",
        });
      } catch (storeErr) {
        console.error("[contact] message was emailed but not stored on a client:", storeErr instanceof Error ? storeErr.message : "store failed");
      }
    }

    return NextResponse.json({ success: true, shopifySync });
  } catch (err) {
    console.error("Contact email error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
