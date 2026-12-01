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
      <header className="header">
        <h1>Website Uptime Monitor</h1>
        <button className="btn" onClick={() => runChecks(true)} disabled={checking}>
          {checking ? "Checking..." : "Check now"}
        </button>
      </header>

      <div className="summary">
        <span style={{ color: "#16a34a" }}>● {count("UP")} up</span>
        <span style={{ color: "#d97706" }}>● {count("SLOW")} slow</span>
        <span style={{ color: "#dc2626" }}>● {count("DOWN")} down</span>
      </div>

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