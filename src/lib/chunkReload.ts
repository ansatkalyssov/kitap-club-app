/**
 * Жаңа нұсқа шыққанда браузерде ескі бет ашық тұрса, ол келесі бетке
 * өткенде ескі нұсқаның JS бөліктерін сұрайды. Оларды Vercel енді бермейді
 * де, «Application error: a client-side exception» шығады. Бетті қайта
 * жүктесе, жаңа нұсқа ашылып, қате өзінен кетеді.
 *
 * Бір рет қана қайта жүктейміз: басқа себептен шыққан қате шексіз
 * қайталанбасын.
 */
const KEY = "oq_chunk_reload_at";

export function isChunkError(error: unknown): boolean {
  const e = error as { name?: string; message?: string } | null;
  const text = `${e?.name ?? ""} ${e?.message ?? ""}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Importing a module script failed/i.test(text);
}

/** @returns қайта жүктеу басталды ма */
export function reloadOnceForChunkError(error: unknown): boolean {
  if (typeof window === "undefined" || !isChunkError(error)) return false;
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {}
  window.location.reload();
  return true;
}
