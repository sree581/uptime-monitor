export const SLOW_MS = 2000;     // slower than 2 seconds = SLOW
export const TIMEOUT_MS = 10000; // no answer in 10 seconds = DOWN

export async function checkUrl(url) {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "UptimeMonitorBot/1.0" },
    });
    const responseMs = Date.now() - started;
    await res.body?.cancel(); // we don't need the page content

    if (res.status >= 400) {
      return {
        status: "DOWN",
        statusCode: res.status,
        responseMs,
        errorCode: `HTTP_${res.status}`,
        errorMessage: `${res.status} ${res.statusText}`,
      };
    }
    return {
      status: responseMs > SLOW_MS ? "SLOW" : "UP",
      statusCode: res.status,
      responseMs,
      errorCode: null,
      errorMessage: null,
    };
  } catch (err) {
    // no answer at all: DNS failure, SSL problem, refused, timeout...
    const errorCode =
      err.name === "TimeoutError"
        ? "TIMEOUT"
        : err.cause?.code || err.code || "UNKNOWN";
    return {
      status: "DOWN",
      statusCode: null,
      responseMs: null,
      errorCode,
      errorMessage: err.cause?.message || err.message,
    };
  }
}