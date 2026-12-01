export function normalizeUrl(input) {
  let text = (input || "").trim();
  if (!text) return { error: "Please enter a website address." };

  // allow typing "example.com" without https://
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;

  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    return { error: "That does not look like a valid website address." };
  }

  const host = parsed.hostname.toLowerCase();
  const isPrivate =
    host === "localhost" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);

  if (isPrivate) {
    return { error: "Private or local addresses cannot be monitored." };
  }
  if (!host.includes(".")) {
    return { error: "That does not look like a valid website address." };
  }
  return { url: parsed.toString() };
}