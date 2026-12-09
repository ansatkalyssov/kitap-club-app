import "server-only";

/**
 * УАҚЫТША: беттердің қай бөлігі баяу екенін табу үшін.
 *
 * Vercel журналына бір жол жазады:
 *   [timing] /dashboard cold total=1840ms layout.user=35ms stats=920ms …
 *
 * «cold» — функция осы сұраныста жаңа іске қосылды (суық іске қосылу).
 * Себебі табылған соң бұл файл мен оның шақырулары алынып тасталады.
 */

let warm = false;

export function timer(route: string) {
  const cold = !warm;
  warm = true;
  const t0 = Date.now();
  const marks: string[] = [];

  return {
    /** Уәдені өлшейді де, нәтижесін өзгеріссіз қайтарады */
    async t<T>(label: string, p: PromiseLike<T>): Promise<T> {
      const s = Date.now();
      try {
        return await p;
      } finally {
        marks.push(`${label}=${Date.now() - s}ms`);
      }
    },
    done() {
      console.log(`[timing] ${route}${cold ? " cold" : ""} total=${Date.now() - t0}ms ${marks.join(" ")}`);
    },
  };
}
