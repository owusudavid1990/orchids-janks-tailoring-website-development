/**
 * Signature and shop offers for emails a customer or client receives.
 *
 * The signature matches the one saved on jankstailoring@gmail.com, with the
 * logo above it. The offers are the discounts Shopify currently has active:
 * WELCOME15, WELCOME10, JANKSWELCOME15, and the automatic pocket-square offer.
 * The expired Black Friday discount is not included.
 * The phone is the signature number only.
 */

export const LOGO_URL = "https://jankstailoring.com/janks-logo.webp";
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

const OFFERS: Offer[] = [
  {
    label: "WELCOME15",
    detail:
      "15% off 3 collections, one use per customer. 15% off your first order on ties, cufflinks and pocket squares. Does not combine with other offers. Free UK delivery on orders of £50 and over.",
  },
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
          <img src="${LOGO_URL}" alt="JANKS Tailoring" width="280" height="160" style="display:block;border:0;outline:none;text-decoration:none;width:280px;max-width:100%;height:auto;background:#000000;" />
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
    "Current offers",
    offers,
    "",
    `Join our mailing list: ${MAILING_LIST_URL}`,
  ].join("\n");
}
