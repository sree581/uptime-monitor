"use client";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";

const LABELS = { UP: "● UP", SLOW: "▲ SLOW", DOWN: "✕ DOWN", PENDING: "… WAIT" };

function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export default function SiteCard({ site, onDelete }) {
  const latest = site.latest;
  const status = latest ? latest.status : "PENDING";

  const chartData = site.checks.map((c) => ({
    time: new Date(c.checkedAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    ms: c.responseMs,
  }));

  const tick = { fontSize: 11, fontFamily: "Space Mono, monospace", fill: "#111111" };

  return (
    <div className="window">
      <div className="titlebar">
        <span className="titlebar-title">{hostOf(site.url)}.exe</span>
        <div className="win-btns">
          <button
            className="win-btn"
            title="Stop monitoring this site"
            onClick={() => onDelete(site.id)}
          >
            ✕
          </button>
        </div>
      </div>

      <div className="win-body">
        <div className="card-top">
          <div>
            <div className="site-url">{site.url}</div>
            <div className="meta">
              {latest?.status_code ? `HTTP ${latest.status_code} · ` : ""}
              {latest?.response_ms != null ? `${latest.response_ms} ms` : "no response"}
            </div>
          </div>
          <span className={`badge badge-${status}`}>{LABELS[status]}</span>
        </div>

        <div className="uptime-label">
          UPTIME (24H): <strong>{site.uptime != null ? `${site.uptime}%` : "--"}</strong>
        </div>
        <div className="bar">
          <div className="bar-fill" style={{ width: `${site.uptime ?? 0}%` }} />
        </div>

        <div className="strip" title="Recent checks, oldest to newest">
          {site.checks.map((c, i) => (
            <span key={i} className={`dot dot-${c.status}`} />
          ))}
        </div>

        <div className="chart">
          {chartData.length > 1 ? (
            <ResponsiveContainer width="100%" height={130}>
              <LineChart data={chartData}>
                <CartesianGrid stroke="rgba(17,17,17,0.2)" strokeDasharray="2 4" />
                <XAxis dataKey="time" tick={tick} stroke="#111111" />
                <YAxis tick={tick} stroke="#111111" unit="ms" width={58} />
                <Tooltip
                  contentStyle={{
                    border: "2px solid #111111",
                    borderRadius: 0,
                    background: "#fffff0",
                    fontFamily: "Space Mono, monospace",
                    fontSize: 12,
                  }}
                />
                <Line
                  type="stepAfter"
                  dataKey="ms"
                  stroke="#111111"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">Chart appears after a few checks...</div>
          )}
        </div>

        {latest?.ai_explanation && status !== "UP" && (
          <div className="explain">
            <span className="explain-label">★ ERROR LOG / AI EXPLAINS</span>
            {latest.ai_explanation}
          </div>
        )}
      </div>
    </div>
  );
}