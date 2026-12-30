export const groupAvatarTypes = "image/jpeg,image/png,image/webp,image/gif";
export const groupAvatarLimit = 5 * 1024 * 1024;

export async function groupAvatarExtension(file: File) {
  if (!file.size || file.size > groupAvatarLimit) return null;
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  if (header.startsWith("\xff\xd8\xff")) return "jpg";
  if (header.startsWith("\x89PNG\r\n\x1a\n")) return "png";
  if (header.startsWith("GIF87a") || header.startsWith("GIF89a")) return "gif";
  if (header.startsWith("RIFF") && header.slice(8) === "WEBP") return "webp";
  return null;
}
