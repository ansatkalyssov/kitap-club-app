import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/queries";
import Link from "next/link";
import Image from "next/image";
import { Plus, BookMarked, CheckCircle2, Users, User } from "lucide-react";
import ProgressBar from "@/components/ui/ProgressBar";
import EmptyState from "@/components/ui/EmptyState";
import { calcProgress, calcDailyPages, daysUntil, formatDateKz, kzDateStr } from "@/lib/utils";
import { timer } from "@/lib/timing";

async function TrackerPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const { data: trackers } = await supabase
    .from("book_trackers")
    .select("*, club_plans(club_id, clubs(name), books(cover_url))")
    .eq("user_id", user.id)
    .order("deadline", { ascending: true });

  const today = kzDateStr();

  const active = (trackers || []).filter(
    (t) => !t.is_completed && (!t.deadline || t.deadline >= today)
  );
  const completed = (trackers || []).filter(
    (t) => t.is_completed || (t.deadline && t.deadline < today)
  );

  // Тәртіп: ең жақын клуб трекері → жеке трекерлер → клубтың қалған трекерлері
  const sortByDeadline = (a: any, b: any) => (a.deadline || "").localeCompare(b.deadline || "");
  const clubTrackers = active.filter((t: any) => t.club_plan_id).sort(sortByDeadline);
  const personalTrackers = active.filter((t: any) => !t.club_plan_id).sort(sortByDeadline);
  const nearestClubTracker = clubTrackers[0] ?? null;
  const otherClubTrackers = clubTrackers.slice(1);

  type Section = { clubName: string | null; trackers: any[] };
  const sortedGroups: Section[] = [];
  if (nearestClubTracker) sortedGroups.push({ clubName: (nearestClubTracker.club_plans as any)?.clubs?.name || null, trackers: [nearestClubTracker] });
  if (personalTrackers.length > 0) sortedGroups.push({ clubName: null, trackers: personalTrackers });
  if (otherClubTrackers.length > 0) sortedGroups.push({ clubName: (otherClubTrackers[0].club_plans as any)?.clubs?.name || null, trackers: otherClubTrackers });

  return (
      <div className="page-container">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 data-tour="tracker">Кітап Трекері</h1>
            <p className="mt-0.5 text-sm text-gray-500">Оқу прогресіңізді бақылаңыз</p>
          </div>
          <Link href="/tracker/new" className="btn-primary">
            <Plus size={16} /> Жаңа трекер
          </Link>
        </div>

        {/* Active trackers */}
        <section className="mb-8">
          <h2 className="mb-4">Белсенді ({active.length})</h2>
          {active.length === 0 ? (
            <EmptyState
              icon={BookMarked}
              title="Белсенді трекер жоқ"
              description="Жаңа кітап трекері жасаңыз"
              action={
                <Link href="/tracker/new" className="btn-primary">
                  <Plus size={16} /> Жасаңыз
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              {sortedGroups.map((group, gi) => (
                <div key={gi}>
                  {/* Топ тақырыбы */}
                  <div className="mb-3 flex items-center gap-2">
                    {group.clubName ? (
                      <>
                        <Users size={14} className="text-primary-500" />
                        <span className="text-sm font-semibold text-primary-700">
                          {group.clubName}
                        </span>
                      </>
                    ) : (
                      <>
                        <User size={14} className="text-gray-400" />
                        <span className="text-sm font-semibold text-gray-500">
                          Жеке трекерлер
                        </span>
                      </>
                    )}
                    <div className="flex-1 border-t border-gray-100" />
                  </div>

                  {/* Трекер карточкалары */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.trackers.map((t) => {
                      const progress = calcProgress(t.current_page, t.total_pages);
                      const dailyPages = calcDailyPages(t.current_page, t.total_pages, t.deadline);
                      const days = daysUntil(t.deadline);
                      return (
                        <Link
                          key={t.id}
                          href={`/tracker/${t.id}`}
                          className={`card flex flex-col gap-3 hover:border-primary-200 transition ${
                            group.clubName
                              ? "border-l-4 border-l-primary-300"
                              : "border-l-4 border-l-gray-200"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {(t.cover_url || (t.club_plans as any)?.books?.cover_url) ? (
                              <Image
                                src={t.cover_url || (t.club_plans as any).books.cover_url}
                                alt={t.book_title}
                                width={44}
                                height={64}
                                className="h-16 w-11 shrink-0 rounded-lg object-cover border border-gray-200 shadow-sm"
                              />
                            ) : (
                              <div className="flex h-16 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 border border-gray-100">
                                <BookMarked size={18} className="text-primary-300" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-semibold text-gray-900 line-clamp-2">{t.book_title}</p>
                                  {t.book_author && (
                                    <p className="text-xs text-gray-500 mt-0.5">{t.book_author}</p>
                                  )}
                                </div>
                                <span className={`badge shrink-0 ${
                                  days <= 3 ? "badge-yellow" : "badge-green"
                                }`}>
                                  {days === 0 ? "Бүгін" : `${days} күн`}
                                </span>
                              </div>
                            </div>
                          </div>

                          <ProgressBar value={progress} />

                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>{t.current_page} / {t.total_pages} бет</span>
                            {progress < 100 && days > 0 && (
                              <span className="text-primary-600 font-medium">
                                Күнде {dailyPages} бет
                              </span>
                            )}
                          </div>

                          <div className="border-t border-gray-50 pt-2 text-xs text-gray-400">
                            Дедлайн: {formatDateKz(t.deadline)}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Тарих */}
        {completed.length > 0 && (
          <section>
            <h2 className="mb-4 flex items-center gap-2">
              <CheckCircle2 size={18} className="text-primary-500" />
              Тарих ({completed.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {completed.map((t: any) => {
                const isExpired = !t.is_completed && t.deadline && t.deadline < today;
                const clubName = (t.club_plans as any)?.clubs?.name || null;
                return (
                  <Link key={t.id} href={`/tracker/${t.id}`} className="card opacity-75 hover:opacity-100 transition">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 size={20} className={`shrink-0 ${isExpired ? "text-gray-400" : "text-primary-500"}`} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-800 line-clamp-1">{t.book_title}</p>
                        <p className="text-xs text-gray-400">
                          {clubName || "Жеке"} · {formatDateKz(t.deadline)}
                        </p>
                      </div>
                      <span className={`badge shrink-0 ${isExpired ? "badge-gray" : "badge-green"}`}>
                        {isExpired ? "Аяқталды" : "✓"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
  );
}

// УАҚЫТША: бет қанша уақытта жасалатынын журналға жазады (lib/timing.ts)
export default async function TimedTrackerPage() {
  const tm = timer("/tracker");
  try {
    return await TrackerPage();
  } finally {
    tm.done();
  }
}
