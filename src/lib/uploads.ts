// What case documents may be uploaded, and which may be shown in the browser rather than downloaded.
// Shared by the upload input (accept=) and the server action that enforces it.

export const MAX_FILES_PER_UPLOAD = 20;

const EXTENSIONS = ["pdf", "doc", "docx", "rtf", "odt", "txt", "md", "csv", "xls", "xlsx", "ppt", "pptx", "eml", "msg", "png", "jpg", "jpeg", "gif", "webp", "heic", "tif", "tiff", "mp3", "m4a", "wav", "mp4", "mov", "zip"];
export const ACCEPTED_UPLOADS = EXTENSIONS.map((e) => `.${e}`).join(",");

export const extensionOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");
export const isAllowedUpload = (name: string) => EXTENSIONS.includes(extensionOf(name));

/** Only these types are opened inline; everything else downloads, so an uploaded HTML/SVG file can never run in the app's origin. */
const INLINE_SAFE = new Set(["application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp", "text/plain"]);
export const isInlineSafe = (mime: string) => INLINE_SAFE.has(mime.split(";")[0].trim().toLowerCase());
