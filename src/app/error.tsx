"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { reloadOnceForChunkError } from "@/lib/chunkReload";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Жаңа нұсқа шыққаннан кейінгі ескі JS бөліктері — бетті бір рет
    // қайта жүктесе, жаңа нұсқа ашылады (lib/chunkReload.ts)
    reloadOnceForChunkError(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
        <AlertTriangle size={28} className="text-red-500" />
      </div>
      <h1 className="text-xl text-gray-900">Қате орын алды</h1>
      <p className="text-sm text-gray-500">Бірдеңе дұрыс болмады. Қайталап көріңіз.</p>
      <button onClick={reset} className="btn-primary mt-2">
        Қайталау
      </button>
      {/* Қатенің қысқа мәтіні: скриншоттан себебін табу үшін */}
      <p className="max-w-sm break-words font-mono text-[11px] text-gray-400">
        {error.name}: {error.message}
        {error.digest ? ` · ${error.digest}` : ""}
      </p>
    </div>
  );
}
