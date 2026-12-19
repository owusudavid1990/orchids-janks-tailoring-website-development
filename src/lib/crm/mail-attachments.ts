/**
 * Limits and checks for files an admin attaches to a client email.
 * Shared by the Mail compose form and the send route. Nothing here sends mail.
 */

export const MAIL_ATTACHMENT_MAX_COUNT = 10;
/**
 * Vercel Functions reject request bodies over 4.5 MB.
 * 4 MB of files leaves room for the rest of the multipart form.
 */
export const MAIL_ATTACHMENT_MAX_TOTAL_BYTES = 4 * 1024 * 1024;
export const MAIL_ATTACHMENT_MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAIL_ATTACHMENT_MAX_NAME = 180;

export const MAIL_ATTACHMENT_ACCEPT = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".csv",
  ".rtf",
  ".odt",
  ".ods",
  ".odp",
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".heic",
  ".heif",
  ".tif",
  ".tiff",
].join(",");

const ALLOWED_EXTENSIONS = new Set(MAIL_ATTACHMENT_ACCEPT.split(",").map((item) => item.slice(1)));

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "application/rtf",
  "text/rtf",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/tiff",
]);

export interface MailAttachmentMeta {
  name: string;
  size: number;
  type: string;
}

export function formatMailAttachmentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  const megabytes = bytes / (1024 * 1024);
  return `${Number.isInteger(megabytes) ? megabytes.toFixed(0) : megabytes.toFixed(1)} MB`;
}

export function mailAttachmentFilename(name: string): string {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").replace(/^\.+/, "").trim();
  return cleaned.slice(0, MAIL_ATTACHMENT_MAX_NAME);
}

function extensionOf(filename: string): string {
  const at = filename.lastIndexOf(".");
  if (at <= 0 || at === filename.length - 1) return "";
  return filename.slice(at + 1).toLowerCase();
}

function typeAllowed(type: string, extension: string): boolean {
  const mime = type.trim().toLowerCase();
  if (!mime || mime === "application/octet-stream") return ALLOWED_EXTENSIONS.has(extension);
  return ALLOWED_TYPES.has(mime) && ALLOWED_EXTENSIONS.has(extension);
}

export function validateMailAttachmentMeta(
  files: MailAttachmentMeta[],
): { ok: true; files: MailAttachmentMeta[] } | { ok: false; error: string } {
  if (files.length === 0) return { ok: true, files: [] };
  if (files.length > MAIL_ATTACHMENT_MAX_COUNT) {
    return { ok: false, error: `Attach at most ${MAIL_ATTACHMENT_MAX_COUNT} files.` };
  }

  const prepared: MailAttachmentMeta[] = [];
  let total = 0;
  for (const file of files) {
    const name = mailAttachmentFilename(file.name);
    if (!name) return { ok: false, error: "Each attachment needs a file name." };
    const extension = extensionOf(name);
    if (!ALLOWED_EXTENSIONS.has(extension) || !typeAllowed(file.type, extension)) {
      return { ok: false, error: `${name} cannot be attached. Use a document, image, or PDF.` };
    }
    if (!Number.isFinite(file.size) || file.size <= 0) {
      return { ok: false, error: `${name} is empty.` };
    }
    if (file.size > MAIL_ATTACHMENT_MAX_FILE_BYTES) {
      return { ok: false, error: `${name} is larger than ${formatMailAttachmentSize(MAIL_ATTACHMENT_MAX_FILE_BYTES)}.` };
    }
    total += file.size;
    if (total > MAIL_ATTACHMENT_MAX_TOTAL_BYTES) {
      return { ok: false, error: `Attachments together must be ${formatMailAttachmentSize(MAIL_ATTACHMENT_MAX_TOTAL_BYTES)} or less.` };
    }
    prepared.push({ name, size: file.size, type: file.type.trim() || "application/octet-stream" });
  }
  return { ok: true, files: prepared };
}

export function mailAttachmentContentType(filename: string, type: string): string {
  const mime = type.trim().toLowerCase();
  if (mime && mime !== "application/octet-stream") return mime;
  const extension = extensionOf(mailAttachmentFilename(filename));
  if (extension === "pdf") return "application/pdf";
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  if (extension === "png") return "image/png";
  if (extension === "gif") return "image/gif";
  if (extension === "webp") return "image/webp";
  if (extension === "txt") return "text/plain";
  if (extension === "csv") return "text/csv";
  if (extension === "doc") return "application/msword";
  if (extension === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (extension === "xls") return "application/vnd.ms-excel";
  if (extension === "xlsx") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (extension === "ppt") return "application/vnd.ms-powerpoint";
  if (extension === "pptx") return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  return "application/octet-stream";
}
