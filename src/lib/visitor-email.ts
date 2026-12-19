import { customerFooterHtml, customerFooterText } from "@/lib/email-footer";

export interface VisitorConfirmationInput {
  isConsultation: boolean;
  nameHtml: string;
  nameText: string;
  serviceHtml: string;
  serviceText: string;
  /** Message already escaped, with newlines turned into <br/>. Empty when there is none. */
  messageHtml: string;
  messageText: string;
}

/**
 * Confirmation sent to the person who submitted the contact form.
 * Used for a message, a consultation request, and the newsletter acknowledgement
 * that already shares this send. Not used for the notice that goes to JANKS.
 */
export function renderVisitorConfirmation(input: VisitorConfirmationInput): { html: string; text: string } {
  const heading = input.isConsultation ? "Consultation Request Received" : "Message Received";
  const htmlParagraph = input.isConsultation
    ? `Thank you for your consultation request${input.serviceHtml ? ` for a <strong style="color: #FAF9F7;">${input.serviceHtml}</strong>` : ""}. A member of the JANKS team will be in touch within <strong style="color: #BDA055;">24 hours</strong> to confirm your appointment details.`
    : `Thank you for reaching out to JANKS Tailoring. We have received your message and will get back to you within <strong style="color: #BDA055;">24 hours</strong>.`;
  const textParagraph = input.isConsultation
    ? `Thank you for your consultation request${input.serviceText ? ` for a ${input.serviceText}` : ""}. A member of the JANKS team will be in touch within 24 hours to confirm your appointment details.`
    : `Thank you for reaching out to JANKS Tailoring. We have received your message and will get back to you within 24 hours.`;

  const html = `
        <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #1c1c1c; color: #FAF9F7; padding: 40px;">
          <div style="border-bottom: 1px solid #BDA055; padding-bottom: 24px; margin-bottom: 24px;">
            <h1 style="font-size: 24px; color: #BDA055; margin: 0 0 4px;">${heading}</h1>
            <p style="color: #999; font-size: 13px; margin: 0;">JANKS Tailoring, London</p>
          </div>
          <p style="font-size: 15px; margin-bottom: 24px;">Dear ${input.nameHtml},</p>
          <p style="font-size: 14px; color: #bbb; line-height: 1.7; margin-bottom: 24px;">
            ${htmlParagraph}
          </p>
          ${input.messageHtml ? `
          <div style="border-left: 2px solid #BDA055; padding-left: 16px; margin-bottom: 32px;">
            <p style="font-size: 13px; color: #777; line-height: 1.6; margin: 0;">${input.messageHtml}</p>
          </div>` : ""}
          <p style="font-size: 13px; color: #777; line-height: 1.6;">
            If you have any further questions, please reply to this email or call us on <a href="tel:+447565533096" style="color: #BDA055;">+44 7565 533096</a>.
          </p>
          ${customerFooterHtml("dark")}
        </div>`;

  const text = [
    `Dear ${input.nameText},`,
    "",
    textParagraph,
    input.messageText.trim() ? `\n${input.messageText.trim()}\n` : "",
    "If you have any further questions, please reply to this email or call us on +44 7565 533096.",
    "",
    customerFooterText(),
  ].join("\n");

  return { html, text };
}
