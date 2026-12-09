import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import BrandSpiral from "@/components/ui/BrandSpiral";

/** Мыңдықтарды бос орынмен бөлу (сервер мен браузерде бірдей) */
function formatCount(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/**
 * Сандар жолағына — оқырман, клуб, кітап саны. Кіріп-шықпаған адам да
 * көретін бет болғандықтан, RLS-ті айналып өтетін клиент керек. Сұрау
 * сәтсіз болса, жолақ жай ғана көрсетілмейді.
 *
 * Сандар сағатына бір рет қана есептеледі: әр кірген сайын базаға үш
 * сұрау жіберу бетті баяулатады, ал сандар минут сайын өзгермейді.
 */
const cachedCounts = unstable_cache(fetchCounts, ["landing-counts"], { revalidate: 3600 });

/** Қате лақтырылады — сонда сәтсіз нәтиже бір сағатқа кэште қалып қоймайды */
async function fetchCounts() {
  const db = createAdminClient();
  const [readers, clubs, books] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("clubs").select("id", { count: "exact", head: true }),
    db.from("books").select("id", { count: "exact", head: true }),
  ]);
  if (readers.error || clubs.error || books.error) throw new Error("landing counts failed");
  return { readers: readers.count ?? 0, clubs: clubs.count ?? 0, books: books.count ?? 0 };
}

async function getCounts() {
  try {
    return await cachedCounts();
  } catch {
    return null;
  }
}

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; error?: string }>;
}) {
  const sp = await searchParams;

  // Google OAuth code осында келсе — /auth/callback-ке жіберу
  if (sp.code) {
    redirect(`/auth/callback?code=${sp.code}`);
  }

  const counts = await getCounts();

  // Instagram каруселіндегі мәтіндер (3–5-слайдтар)
  const features = [
    {
      title: "Оқығаныңызды белгілеңіз",
      desc: "Неше бет оқығаныңызды енгізе отырып, күнделікті прогресіңізді бақылай аласыз.",
    },
    {
      title: "Ынталандыру жүйесі",
      desc: "Кітап оқыған әр күніңіз үшін «жұлдыз» аласыз.",
    },
    {
      title: "Клубпен бірге оқыңыз",
      desc: "Бір клубтың мүшесі атанып, кітабыңызды сол клубтың оқырмандарымен бірге оқыңыз.",
    },
  ];

  return (
    <main className="min-h-screen bg-cream">
      {/* Hero — Instagram каруселіндегідей: қою жасыл, бозаң бұлдыр иірімдер */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-700 to-primary-900 px-6 pb-14 pt-20 text-center text-white sm:pb-24 sm:pt-32">
        <BrandSpiral
          className="pointer-events-none absolute -left-40 top-40 h-[420px] w-[420px] rotate-[30deg] text-white/[0.06] sm:-left-24 sm:h-[560px] sm:w-[560px]"
          strokeWidth={10}
        />
        <BrandSpiral
          className="pointer-events-none absolute -right-20 -top-28 h-[300px] w-[300px] rotate-[200deg] text-white/[0.06] sm:h-[420px] sm:w-[420px]"
          strokeWidth={10}
        />
        <div className="relative mx-auto max-w-2xl">
          <div className="mb-6 flex justify-center">
            <Image
              src="/icon-512.png"
              alt="Oqyrman"
              width={80}
              height={80}
              priority
              className="h-20 w-20 rounded-[22px] shadow-xl shadow-black/30"
            />
          </div>
          <h1 className="text-5xl leading-tight tracking-wide text-white sm:text-6xl">Oqyrman</h1>
          <p className="mt-4 text-lg text-white/80">
            Кітап оқуды <span className="text-gold-400">дағдыға</span> айналдырыңыз.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-2xl bg-gold-400 px-8 py-3.5 font-extrabold text-primary-900 shadow-lg shadow-black/25 transition hover:bg-gold-300 active:scale-95"
            >
              Бастау <ArrowRight size={18} strokeWidth={2.4} />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        {counts && (
          <div className="my-5 flex justify-around rounded-2xl bg-primary-900 px-4 py-5 text-center text-white sm:my-8">
            {[
              { n: counts.readers, label: "оқырман" },
              { n: counts.clubs, label: "клуб" },
              { n: counts.books, label: "кітап" },
            ].map(({ n, label }) => (
              <div key={label}>
                <p className="font-serif text-3xl text-gold-400 tabular-nums">{formatCount(n)}</p>
                <p className="mt-0.5 text-xs text-white/75">{label}</p>
              </div>
            ))}
          </div>
        )}

        <section className="grid gap-3 pb-12 pt-1 sm:grid-cols-3 sm:gap-4">
          {features.map(({ title, desc }) => (
            <div key={title} className="flex items-start gap-3.5 rounded-2xl border border-cream-line bg-white p-4 sm:flex-col sm:p-5">
              <BrandSpiral variant="small" className="h-[22px] w-[22px] shrink-0 text-gold-400" />
              <div>
                <h3 className="mb-0.5 text-[15.5px] font-bold text-primary-900">{title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{desc}</p>
              </div>
            </div>
          ))}
        </section>
      </div>

      <footer className="border-t border-cream-line py-6 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Oqyrman
      </footer>
    </main>
  );
}
