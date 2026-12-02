"use client";
import { useEffect, useState, useCallback } from "react";
import SiteCard from "./components/SiteCard";

export default function Home() {
  const [sites, setSites] = useState([]);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSites = useCallback(async () => {
    try {
      const res = await fetch("/api/sites", { cache: "no-store" });
      if (res.ok) setSites(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  const runChecks = useCallback(
    async (force = false) => {
      setChecking(true);
      try {
        await fetch("/api/check" + (force ? "?force=1" : ""), { method: "POST" });
      } catch {}
      await loadSites();
      setChecking(false);
    },
    [loadSites]
  );

  useEffect(() => {
    loadSites();
    runChecks();
    const timer = setInterval(() => runChecks(), 60000); // every 60s
    return () => clearInterval(timer);
  }, [loadSites, runChecks]);

  async function addSite(e) {
    e.preventDefault();
    setError("");
    setAdding(true);
    const res = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Something went wrong.");
    else setUrl("");
    setAdding(false);
    loadSites();
  }

  async function removeSite(id) {
    if (!confirm("Stop monitoring this website?")) return;
    await fetch("/api/sites/" + id, { method: "DELETE" });
    loadSites();
  }

  const count = (s) => sites.filter((x) => (x.latest?.status || "") === s).length;

  return (
    <main className="container">
      <section className="window header">
        <div className="titlebar">
          <span>UPTIME.EXE</span>
          <div className="win-btns">
            <span className="win-btn">—</span>
            <span className="win-btn">□</span>
          </div>
        </div>
        <div className="win-body header-row">
          <div>
            <h1>
              ✦ Website Uptime Monitor<span className="blink">_</span>
            </h1>
            <p className="tagline">~ watching the web so you don&apos;t have to ~</p>
          </div>
          <button className="btn" onClick={() => runChecks(true)} disabled={checking}>
            {checking ? "Checking..." : "Check now"}
          </button>
        </div>
      </section>

      <section className="window">
        <div className="titlebar">
          <span>ADD_WEBSITE.EXE</span>
        </div>
        <div className="win-body">
          <form className="add-form" onSubmit={addSite}>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="example.com or https://example.com"
            />
            <button className="btn" disabled={adding}>
              {adding ? "Adding..." : "Add website"}
            </button>
          </form>
          {error && <p className="error">{error}</p>}
        </div>
      </section>

      <div className="summary">
        <span className="chip chip-UP">● {count("UP")} UP</span>
        <span className="chip chip-SLOW">▲ {count("SLOW")} SLOW</span>
        <span className="chip chip-DOWN">✕ {count("DOWN")} DOWN</span>
      </div>

      {loading ? (
        <p className="meta">Loading...</p>
      ) : sites.length === 0 ? (
        <p className="meta">No websites yet. Add one above to start monitoring.</p>
      ) : (
        <div className="grid">
          {sites.map((site) => (
            <SiteCard key={site.id} site={site} onDelete={removeSite} />
          ))}
        </div>
      )}
    </main>
  );
}