"use client";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";

const COLORS = { UP: "#16a34a", SLOW: "#d97706", DOWN: "#dc2626", PENDING: "#6b7280" };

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

  return (
    <div className="card">
      <div className="card-top">
        <div>
          <div className="site-url">{site.url}</div>
          <div className="meta">
            {latest?.status_code ? `HTTP ${latest.status_code} · ` : ""}
            {latest?.response_ms != null ? `${latest.response_ms} ms` : "no response"}
          </div>
        </div>
        <span className="badge" style={{ background: COLORS[status] }}>
          {status}
        </span>
      </div>

      <div className="uptime">
        Uptime (24h):{" "}
        <strong>{site.uptime != null ? `${site.uptime}%` : "–"}</strong>
      </div>

      <div className="strip" title="Last checks, oldest to newest">
        {site.checks.map((c, i) => (
          <span key={i} className="strip-dot" style={{ background: COLORS[c.status] }} />
        ))}
      </div>

      <div className="chart">
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} unit="ms" width={55} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="ms"
                stroke="#2563eb"
                dot={false}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="meta">Chart appears after a few checks.</div>
        )}
      </div>

      {latest?.ai_explanation && status !== "UP" && (
        <div className="explain">
          <strong>What went wrong:</strong> {latest.ai_explanation}
        </div>
      )}

      <button className="link-btn" onClick={() => onDelete(site.id)}>
        Remove
      </button>
    </div>
  );
}