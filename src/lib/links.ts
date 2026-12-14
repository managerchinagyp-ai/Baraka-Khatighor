/** Makes an address pasted without "https://" a full one, so a link never turns into a relative path. */
export function fullUrl(address: string): string {
  const trimmed = address.trim();
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^http:\/\//i, "").replace(/^\/+/, "")}`;
}
