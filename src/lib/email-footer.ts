/**
 * Signature and shop offers for emails a customer or client receives.
 *
 * The signature matches the one saved on jankstailoring@gmail.com, with the
 * gold and green signature logo above it. WELCOME15 is shown as the website
 * welcome popup. WELCOME10, JANKSWELCOME15, and the pocket-square offer follow.
 * The expired Black Friday discount is not included.
 * The phone is the signature number only.
 */

export const LOGO_URL = "https://jankstailoring.com/email/janks-signature-logo.png";
export const CUFFLINK_URL = "https://jankstailoring.com/cufflink-collection.webp";
export const ACCESSORIES_URL = "https://jankstailoring.com/category";
export const SHOP_URL = "https://shop.jankstailoring.com";
export const MAILING_LIST_URL = "https://jankstailoring.com/#mailing-list";
export const BOOK_URL = "https://jankstailoring.com/book";
export const SITE_URL = "https://jankstailoring.com";
export const SIGNATURE_EMAIL = "jankstailoring@gmail.com";
export const SIGNATURE_PHONE = "+44 7565 533096";

export type EmailTone = "light" | "dark";

const TONES: Record<EmailTone, { name: string; muted: string; link: string; gold: string; rule: string }> = {
  light: { name: "#111111", muted: "#333333", link: "#111111", gold: "#6B5424", rule: "#d9d3c7" },
  dark: { name: "#FAF9F7", muted: "#d5d5d5", link: "#BDA055", gold: "#BDA055", rule: "#333333" },
};

interface Offer {
  label: string;
  detail: string;
}

const WELCOME15 = {
  kicker: "Welcome to JANKS",
  heading: "15% Off Your First Order",
  detail:
    "Ties, cufflinks, and pocket squares — ready to ship. Does not combine with other offers. Free UK delivery on orders of £50 and over.",
  code: "WELCOME15",
};

const OFFERS: Offer[] = [
  {
    label: "WELCOME10",
    detail: "Welcome / Newsletter Signup, 10% off entire order, one use per customer. Does not combine with other offers.",
  },
  {
    label: "JANKSWELCOME15",
    detail: "New Customer Welcome Offer, 15% off entire order, one use per customer. Does not combine with other offers.",
  },
  {
    label: "Complete the look",
    detail: "£5 off a pocket square with any tie, applied automatically.",
  },
];

/** The website welcome popup, laid out with a table so mail clients keep the photo beside the offer. */
function welcomePopupHtml(): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#FAF9F7;margin:0 0 18px;">
      <tr>
        <td width="188" valign="middle" style="width:188px;background:#FAF9F7;font-size:0;line-height:0;">
          <img src="${CUFFLINK_URL}" alt="JANKS Tailoring accessories" width="188" height="251" style="display:block;border:0;outline:none;text-decoration:none;width:188px;max-width:100%;height:auto;" />
        </td>
        <td valign="middle" style="background:#FAF9F7;padding:22px 18px;font-family:Georgia,serif;">
          <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:#BDA055;">${WELCOME15.kicker}</p>
          <p style="margin:0 0 10px;font-family:Georgia,serif;font-size:22px;line-height:1.2;color:#2D2D2D;">${WELCOME15.heading}</p>
          <p style="margin:0 0 16px;font-family:Georgia,serif;font-size:13px;line-height:1.5;color:#5c5852;">${WELCOME15.detail}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin:0 0 14px;">
            <tr>
              <td style="border:1px dashed #c8c2b8;padding:12px 14px;font-family:Georgia,serif;font-size:16px;letter-spacing:0.15em;color:#2D2D2D;">${WELCOME15.code}</td>
            </tr>
          </table>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
            <tr>
              <td align="center" bgcolor="#2D2D2D" style="background:#2D2D2D;">
                <a href="${ACCESSORIES_URL}" target="_blank" style="display:block;padding:14px 12px;font-family:Georgia,serif;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#FAF9F7;text-decoration:none;">Browse accessories</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
}

function offerLink(offer: Offer, tone: EmailTone): string {
  const color = TONES[tone];
  return `<a href="${SHOP_URL}" target="_blank" style="display:block;margin:0 0 14px;font-family:Georgia,serif;font-size:13px;line-height:1.55;color:${color.muted};text-decoration:none;">
      <span style="color:${color.link};text-decoration:underline;">${offer.label}</span><span style="color:${color.muted};text-decoration:none;"> — ${offer.detail}</span>
    </a>`;
}

/** HTML signature, then the live offers, then the mailing-list link. Inline styles only. */
export function customerFooterHtml(tone: EmailTone): string {
  const color = TONES[tone];
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin-top:28px;">
      <tr>
        <td style="padding-top:22px;border-top:1px solid ${color.rule};font-family:Georgia,serif;">
          <img src="${LOGO_URL}" alt="JANKS Tailoring" width="320" height="180" style="display:block;border:0;outline:none;text-decoration:none;width:320px;max-width:100%;height:auto;background:#000000;" />
          <p style="margin:14px 0 0;font-family:Georgia,serif;font-size:15px;line-height:1.4;color:${color.name};">Kwaku Acheampong</p>
          <p style="margin:2px 0 0;font-family:Georgia,serif;font-size:13px;line-height:1.5;color:${color.muted};">CEO &amp; Creative Director, JANKS Tailoring Ltd</p>
          <p style="margin:2px 0 0;font-family:Georgia,serif;font-size:13px;line-height:1.5;"><a href="${SITE_URL}" target="_blank" style="color:${color.link};text-decoration:underline;">jankstailoring.com</a></p>
          <p style="margin:2px 0 0;font-family:Georgia,serif;font-size:13px;line-height:1.5;"><a href="mailto:${SIGNATURE_EMAIL}" target="_blank" style="color:${color.link};text-decoration:underline;">${SIGNATURE_EMAIL}</a></p>
          <p style="margin:2px 0 0;font-family:Georgia,serif;font-size:13px;line-height:1.5;color:${color.muted};">${SIGNATURE_PHONE}</p>
          <p style="margin:2px 0 0;font-family:Georgia,serif;font-size:13px;line-height:1.5;color:${color.muted};">Book an appointment: <a href="${BOOK_URL}" target="_blank" style="color:${color.link};text-decoration:underline;">${BOOK_URL}</a></p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:22px;font-family:Georgia,serif;">
          ${welcomePopupHtml()}
          <p style="margin:0 0 12px;font-family:Georgia,serif;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${color.gold};">Current offers</p>
          ${OFFERS.map((offer) => offerLink(offer, tone)).join("")}
          <p style="margin:4px 0 0;font-family:Georgia,serif;font-size:13px;line-height:1.5;"><a href="${MAILING_LIST_URL}" target="_blank" style="color:${color.link};text-decoration:underline;">Join our mailing list</a></p>
        </td>
      </tr>
    </table>`;
}

/** Plain-text signature and offers, in the same order as the HTML. */
export function customerFooterText(): string {
  const offers = OFFERS.map((offer) => `${offer.label}: ${offer.detail}\n${SHOP_URL}`).join("\n\n");
  return [
    "Kwaku Acheampong",
    "CEO & Creative Director, JANKS Tailoring Ltd",
    SITE_URL,
    SIGNATURE_EMAIL,
    SIGNATURE_PHONE,
    `Book an appointment: ${BOOK_URL}`,
    "",
    WELCOME15.kicker,
    WELCOME15.heading,
    WELCOME15.detail,
    WELCOME15.code,
    `Browse accessories: ${ACCESSORIES_URL}`,
    "",
    "Current offers",
    offers,
    "",
    `Join our mailing list: ${MAILING_LIST_URL}`,
  ].join("\n");
}
