"use client";

import { useEffect } from "react";
import { reloadOnceForChunkError } from "@/lib/chunkReload";

/**
 * Түбірлік layout-тағы қате. Бұл файл болмаса, Next.js тек «Application
 * error: a client-side exception» деп жазады да, не болғанын білу мүмкін
 * болмайды. Сондықтан қатенің қысқа мәтінін де көрсетеміз — оқырман
 * скриншот жіберсе, себебі көрінеді.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    reloadOnceForChunkError(error);
  }, [error]);

  return (
    <html lang="kk">
      <body style={{ margin: 0, background: "#faf7f0", fontFamily: "Georgia, serif" }}>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center" }}>
          <h1 style={{ margin: 0, fontSize: 22, color: "#0c3b22" }}>Қате орын алды</h1>
          <p style={{ margin: 0, fontSize: 15, color: "#555" }}>Бетті қайта жүктеп көріңіз.</p>
          <button
            onClick={() => window.location.reload()}
            style={{ border: 0, borderRadius: 12, padding: "10px 20px", background: "#0c3b22", color: "#fff", fontSize: 15 }}
          >
            Қайта жүктеу
          </button>
          <p style={{ margin: 0, maxWidth: 420, fontSize: 11, color: "#999", fontFamily: "monospace", wordBreak: "break-word" }}>
            {error.name}: {error.message}
            {error.digest ? ` · ${error.digest}` : ""}
          </p>
        </div>
      </body>
    </html>
  );
}
