function ruleBasedExplanation(url, result) {
  const { errorCode, statusCode, status, responseMs } = result;

  if (status === "SLOW") {
    return `The site is working but slow: it took about ${(responseMs / 1000).toFixed(1)} seconds to respond. The server may be busy or have limited resources.`;
  }

  const known = {
    CERT_HAS_EXPIRED:
      "The website's SSL certificate has expired, so browsers refuse to open it securely. The site owner needs to renew the certificate.",
    DEPTH_ZERO_SELF_SIGNED_CERT:
      "The site uses a self-signed SSL certificate that browsers do not trust. It needs a certificate from a trusted provider.",
    SELF_SIGNED_CERT_IN_CHAIN:
      "The site's SSL certificate chain includes a certificate that is not trusted.",
    UNABLE_TO_VERIFY_LEAF_SIGNATURE:
      "The site's SSL certificate could not be verified, often because the certificate setup is incomplete.",
    ERR_TLS_CERT_ALTNAME_INVALID:
      "The SSL certificate was issued for a different domain name than the one being visited.",
    ENOTFOUND:
      "The domain name could not be found. The domain may have expired, been mistyped, or its DNS settings may be broken.",
    EAI_AGAIN:
      "The domain name lookup failed temporarily. The DNS service may be having trouble.",
    ECONNREFUSED:
      "The server refused the connection. The web server may be stopped or crashed.",
    ECONNRESET:
      "The server cut the connection off unexpectedly. It may be overloaded or restarting.",
    TIMEOUT:
      "The site did not respond within 10 seconds. The server may be overloaded, offline or unreachable.",
    UND_ERR_CONNECT_TIMEOUT:
      "Could not connect to the server in time. It may be offline or unreachable.",
  };
  if (known[errorCode]) return known[errorCode];

  if (statusCode >= 500) {
    return `The server had an internal problem (error ${statusCode}). This is a fault on the website's side, not yours.`;
  }
  if (statusCode === 404) {
    return "The page was not found (404). The address may be wrong or the page was removed.";
  }
  if (statusCode === 403 || statusCode === 401) {
    return `The server refused access (error ${statusCode}). It may block automated visitors or need a login.`;
  }
  return `The check failed (${errorCode}). The site could not be reached.`;
}

export async function explainProblem(url, result) {
  const fallback = ruleBasedExplanation(url, result);
  if (!process.env.GEMINI_API_KEY) return fallback;

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const prompt = `You are a helpful assistant for a website uptime monitor.
A check of ${url} found a problem. Real technical data:
- Status: ${result.status}
- HTTP status code: ${result.statusCode ?? "none (no response)"}
- Error code: ${result.errorCode ?? "none"}
- Error message: ${result.errorMessage ?? "none"}
- Response time: ${result.responseMs ?? "none"} ms

Explain the most likely cause in 1-2 short, simple sentences for a non-technical person, then give one thing to check. Use only the data above. No jargon, no markdown.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) throw new Error(`Gemini returned ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || fallback;
  } catch (err) {
    console.error("AI explanation failed, using fallback:", err.message);
    return fallback;
  }
}