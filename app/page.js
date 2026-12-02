"use client";

import { useState } from "react";

export default function Home() {
  const [id, setId] = useState("");
  const [result, setResult] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch(event) {
    event.preventDefault();
    setResult(null);
    setUpdatedAt(null);
    setMessage("");

    const keyword = id.trim();
    if (!keyword) {
      setMessage("Silakan masukkan Nomor ID.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ id: keyword }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.success) {
        setMessage(payload.message || "Data tidak ditemukan.");
        return;
      }

      setResult(payload.data);
      setUpdatedAt(payload.updatedAt || null);
    } catch {
      setMessage("Tidak dapat menghubungi server. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <section className="card">
        <div className="brand-mark" aria-hidden="true">ID</div>
        <p className="eyebrow">SISTEM INFORMASI</p>
        <h1>Pencarian Data</h1>
        <p className="intro">Masukkan Nomor ID untuk menemukan data.</p>

        <form onSubmit={handleSearch}>
          <label htmlFor="nomor-id">Nomor ID</label>
          <input
            id="nomor-id"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck="false"
            maxLength={30}
            placeholder="Contoh: 10001"
            value={id}
            onChange={(event) => setId(event.target.value)}
            aria-describedby="search-help"
          />
          <small id="search-help">Pencarian hanya dapat dilakukan menggunakan Nomor ID.</small>
          <button type="submit" disabled={loading}>
            {loading ? "Mencari..." : "Cari Data"}
          </button>
        </form>

        {message && <div className="notice error" role="alert">{message}</div>}

        {result && (
          <section className="result" aria-live="polite">
            <div className="result-heading">
              <span className="status-dot" />
              <h2>Data ditemukan</h2>
            </div>
            <dl>
              <div><dt>Nomor ID</dt><dd>{result.nomorId}</dd></div>
              <div><dt>Nama</dt><dd>{result.nama}</dd></div>
              <div><dt>Gender</dt><dd>{result.gender}</dd></div>
              <div><dt>Departemen</dt><dd>{result.departemen}</dd></div>
            </dl>
            {updatedAt && (
              <p className="updated">
                Data terakhir diperbarui:{" "}
                {new Date(updatedAt).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Jakarta",
                })} WIB
              </p>
            )}
          </section>
        )}

        <footer>Data ditampilkan berdasarkan Nomor ID yang dimasukkan.</footer>
      </section>
    </main>
  );
}
