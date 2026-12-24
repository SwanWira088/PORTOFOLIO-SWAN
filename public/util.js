// Hanya izinkan tautan web, email, dan telepon.
export function safeUrl(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(v)) return "mailto:" + v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return "";
  return "https://" + v;
}
