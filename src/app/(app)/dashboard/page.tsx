import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getUser, getProfile } from "@/lib/queries";
import Link from "next/link";
import Image from "next/image";
import { Users, Plus } from "lucide-react";
import PushSubscribe from "@/components/PushSubscribe";
import PushReminderHint from "@/components/PushReminderHint";
import ProgressBar from "@/components/ui/ProgressBar";
import { calcProgress, daysUntil, formatDateKz, kzDateStr, monthBounds } from "@/lib/utils";
import { getUserStats, getReaderRank } from "@/lib/points";
import { getStarWeek } from "@/lib/stars";
import { getClubFeed, getAppFeed, mergeFeeds } from "@/lib/feed";
import NewsFeed from "@/components/dashboard/NewsFeed";
import StarStrip from "@/components/dashboard/StarStrip";
import { BookTracker } from "@/lib/types";
import { timer } from "@/lib/timing";

export default async function DashboardPage() {
  const tm = timer("/dashboard");
  const user = await getUser();
  if (!user) redirect("/login");

  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const today = kzDateStr();

  // Клубтарға тәуелсіз сұраулар бірден басталады. Бұрын олар трекерлер мен
  // клубтардың жүктелуін (wave1) күтетін де, екі кезең бірінің артынан
  // бірі жүріп, басты бет 2 секундтан асатын.
  const appFeedP = tm.t("appFeed", getAppFeed());
  const statsP = tm.t("stats", getUserStats(user.id, monthBounds().start));
  const goalP = supabase
    .from("reading_goals")
    .select("reminder_enabled")
    .eq("user_id", user.id)
    .maybeSingle();
  const starsP = tm.t("stars", getStarWeek(user.id));
  const rankP = tm.t("rank", getReaderRank(user.id));

  // Parallel: trackers + memberships + managedClubs
  const [{ data: trackers }, { data: memberships }, { data: managedClubs }] = await tm.t("wave1", Promise.all([
    supabase
      .from("book_trackers")
      .select("*, club_plans(books(cover_url))")
      .eq("user_id", user.id)
      .eq("is_completed", false)
      .gte("deadline", today)
      .order("deadline", { ascending: true })
      .limit(5),
    supabase
      .from("club_members")
      .select("club_id, clubs(id, name, club_plans(*, books(*)))")
      .eq("user_id", user.id),
    profile.role !== "reader"
      ? supabase
          .from("clubs")
          .select("id, name, club_members(count)")
          .eq("facilitator_id", user.id)
          .eq("is_active", true)
      : Promise.resolve({ data: null }),
  ]));

  const clubIds = memberships?.map((m) => m.club_id) || [];


  // Клубтарды күтетін сұраулар осында қосылады; қалғаны жоғарыда
  // басталып қойған, мұнда тек нәтижесі алынады.
  const [
    { data: upcomingMeetings },
    clubFeed,
    appFeed,
    stats,
    { data: goal },
    starWeek,
    rank,
  ] = await Promise.all([
    // Алдағы талқы
    clubIds.length
      ? supabase
          .from("club_plans")
          .select("id, meeting_date, meeting_location, books(title), clubs(id, name, emblem_url)")
          .in("club_id", clubIds)
          .gte("meeting_date", today)
          .order("meeting_date", { ascending: true })
          .limit(1)
      : Promise.resolve({ data: null }),
    // Клубтағы жаңалықтар — тек мүшеге. Клубсыз оқырманда бос массив.
    tm.t("clubFeed", getClubFeed(user.id, clubIds)),
    // Oqyrman жаңалықтары — бәріне ортақ, сондықтан кэштен келеді
    appFeedP,
    statsP,
    goalP,
    starsP,
    rankP,
  ]);
  tm.done();

  // Клубқа бөлмей, ең соңғы бес жаңалық. Қалғаны /news бетінде.
  const news = mergeFeeds(clubFeed, appFeed, clubIds).slice(0, 5);

  // Нақты оқылып жатқан трекерлер (current_page > 0)
  const inProgressTrackers = (trackers || []).filter((t) => t.current_page > 0);

  const isFacilitatorWithClubs =
    profile.role !== "reader" && managedClubs && managedClubs.length > 0;

  // Трекер картасы — қайта пайдалану үшін
  function TrackerCard({ t }: { t: BookTracker }) {
    const progress = calcProgress(t.current_page, t.total_pages);
    const days = daysUntil(t.deadline);
    return (
      <Link
        href={`/tracker/${t.id}`}
        className={`card block transition hover:border-primary-200 ${
          t.club_plan_id ? "border-l-4 border-l-primary-400" : "border-l-4 border-l-gray-200"
        }`}
      >
        <div className="mb-2 flex items-start gap-3">
          {(t.cover_url || (t.club_plans as any)?.books?.cover_url) ? (
            <Image
              src={t.cover_url || (t.club_plans as any).books.cover_url}
              alt={t.book_title}
              width={36}
              height={52}
              className="h-[52px] w-9 shrink-0 rounded-md object-cover border border-gray-200 shadow-sm"
            />
          ) : null}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 line-clamp-1">{t.book_title}</p>
                {t.book_author && <p className="text-xs text-gray-500">{t.book_author}</p>}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`badge text-xs ${t.club_plan_id ? "badge-green" : "bg-gray-100 text-gray-500"}`}>
                  {t.club_plan_id ? "Клуб" : "Жеке"}
                </span>
                <span className={`badge shrink-0 ${days <= 7 ? "badge-yellow" : "badge-green"}`}>
                  {days === 0 ? "Бүгін" : `${days} күн`}
                </span>
              </div>
            </div>
          </div>
        </div>
        <ProgressBar value={progress} size="sm" />
        <p className="mt-1 text-xs text-gray-500">
          {t.current_page} / {t.total_pages} бет
        </p>
      </Link>
    );
  }

  // Келесі талқы карточкасы
  function MeetingCard({ plan }: { plan: any }) {
    const [py, pm, pd] = plan.meeting_date.split("-").map(Number);
    const d = new Date(py, pm - 1, pd);
    const day = d.getDate();
    const month = d.toLocaleDateString("kk-KZ", { month: "short" }).replace(".", "").toUpperCase();
    const weekday = d.toLocaleDateString("kk-KZ", { weekday: "short" });
    const todayMid = new Date();
    todayMid.setHours(0, 0, 0, 0);
    const diffDays = Math.round((d.getTime() - todayMid.getTime()) / (1000 * 60 * 60 * 24));
    const isClose = diffDays <= 3;

    return (
      // Билет тәрізді: сол жақта жыртылатын түбіртек, оң жақта шақыру
      <Link
        href={`/clubs/${plan.clubs?.id}`}
        className="flex overflow-hidden rounded-2xl border border-cream-line bg-white shadow-sm transition hover:border-primary-200 hover:shadow-md"
      >
        {/* Түбіртек — күні */}
        <div
          className="flex w-[76px] shrink-0 flex-col items-center justify-center bg-gradient-to-br from-primary-700 to-primary-900 px-2 py-5 text-white"
        >
          {/* Жақын талқының күні алтынмен ерекшеленеді */}
          <span className={`font-serif text-[32px] leading-none ${isClose ? "text-gold-400" : "text-white"}`}>{day}</span>
          <span className="mt-1 text-xs font-extrabold uppercase tracking-wider">
            {month}
          </span>
          <span className="mt-0.5 text-[10px] text-white/65">{weekday}</span>
        </div>

        {/* Шақыру */}
        <div className="min-w-0 flex-1 border-l-2 border-dashed border-gold-100 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {plan.clubs?.emblem_url ? (
                <Image
                  src={plan.clubs.emblem_url}
                  alt={plan.clubs.name}
                  width={24}
                  height={24}
                  className="h-6 w-6 shrink-0 rounded-md border border-gray-100 object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-100 text-[10px] font-bold text-primary-700">
                  {(plan.clubs?.name ?? "?").charAt(0)}
                </div>
              )}
              <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-gray-700">
                {plan.clubs?.name}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                isClose ? "bg-gold-50 text-gold-700" : "bg-cream-dark text-gray-500"
              }`}
            >
              {diffDays === 0 ? "Бүгін!" : diffDays === 1 ? "Ертең" : `${diffDays} күн`}
            </span>
          </div>

          <p className="mt-2.5 font-serif text-xl leading-tight text-primary-900">
            {plan.books?.title ?? "Кітап белгіленбеген"}
          </p>

          {plan.meeting_location && (
            <p className="mt-1.5 text-xs leading-snug text-primary-600">
              📍 {plan.meeting_location}
            </p>
          )}
        </div>
      </Link>
    );
  }

  return (
    <div className="page-container">
      {/* Greeting */}
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl text-primary-900">
            Сәлем, {profile.name || "Оқырман"} 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {new Date().toLocaleDateString("kk-KZ", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <PushSubscribe />
      </div>

      <PushReminderHint reminderEnabled={Boolean(goal?.reminder_enabled)} />

      {/* Тұрақтылық: ұпай, рейтиң және жеті күндік жұлдыз жолағы.
          Ескі төрт тақтайшаның орнын басты. */}
      <StarStrip
        points={stats.total}
        levelName={stats.level.name}
        rank={rank}
        week={starWeek}
      />

      {isFacilitatorWithClubs ? (
        /* ── ЖҮРГІЗУШІ: трекерлер сол, клубтар оң ── */
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Трекерлер */}
          <section>
            <div className="section-title">
              <h2>Белсенді трекерлер</h2>
              <Link href="/tracker/new" className="btn-primary py-1.5 px-3 text-xs">
                <Plus size={14} /> Жаңа
              </Link>
            </div>
            {inProgressTrackers.length > 0 ? (
              <div className="space-y-3">
                {inProgressTrackers.map((t) => <TrackerCard key={t.id} t={t as BookTracker} />)}
                <Link href="/tracker" className="text-sm text-primary-600 hover:underline">Барлығын көру →</Link>
              </div>
            ) : (
              <div className="card text-center py-8 text-gray-500 text-sm">
                Оқылып жатқан кітап жоқ.{" "}
                <Link href="/tracker/new" className="text-primary-600 hover:underline">Трекер жасаңыз</Link>
              </div>
            )}
          </section>

          {/* Менің клубтарым */}
          <section>
            <div className="section-title">
              <h2>Менің клубтарым</h2>
              <Link href="/clubs/new" className="btn-primary py-1.5 px-3 text-xs">
                <Plus size={14} /> Клуб жасау
              </Link>
            </div>
            <div className="space-y-3">
              {(managedClubs as any[]).map((c) => (
                <Link key={c.id} href={`/clubs/${c.id}`} className="card block hover:border-primary-200 transition">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-gray-900">{c.name}</p>
                    <span className="badge-green">{c.club_members?.[0]?.count ?? 0} оқырман</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* ── ОҚЫРМАН: келесі талқы жоғарыда, трекерлер төменде ── */
        <div className="space-y-5">
          {/* Келесі талқы / Клубтар CTA */}
          <section>
            {clubIds.length === 0 ? (
              <>
                <div className="section-title">
                  <h2>Клубтар</h2>
                  <Link href="/clubs" className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                    Толығырақ →
                  </Link>
                </div>
                <Link href="/clubs" className="card flex items-center gap-4 hover:border-primary-200 transition">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100">
                    <Users size={20} className="text-primary-600" />
                  </div>
                  <p className="text-sm text-gray-600">
                    Клубқа тіркеліп, кітап талдайтын орта табыңыз
                  </p>
                </Link>
              </>
            ) : (
              <>
                <div className="section-title">
                  <h2>Келесі талқы</h2>
                  <Link href="/meetings" className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                    Толығырақ →
                  </Link>
                </div>
                {upcomingMeetings && upcomingMeetings.length > 0 ? (
                  <div className="space-y-3">
                    {(upcomingMeetings as any[]).map((plan) => (
                      <MeetingCard key={plan.id} plan={plan} />
                    ))}
                  </div>
                ) : (
                  <div className="card text-center py-6 text-gray-500 text-sm">
                    Алдағы талқы жоспарланбаған
                  </div>
                )}
              </>
            )}
          </section>

          {/* Белсенді трекерлер — тек оқылып жатқандар */}
          <section>
            <div className="section-title">
              <h2>Белсенді трекерлер</h2>
              <Link href="/tracker/new" className="btn-primary py-1.5 px-3 text-xs">
                <Plus size={14} /> Жаңа
              </Link>
            </div>
            {inProgressTrackers.length > 0 ? (
              <div className="space-y-3">
                {inProgressTrackers.map((t) => <TrackerCard key={t.id} t={t as BookTracker} />)}
                <Link href="/tracker" className="text-sm text-primary-600 hover:underline">Барлығын көру →</Link>
              </div>
            ) : (
              <div className="card text-center py-8 text-gray-500 text-sm">
                Оқылып жатқан кітап жоқ.{" "}
                <Link href="/tracker/new" className="text-primary-600 hover:underline">Трекер жасаңыз</Link>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Жаңалықтар легі. Клуб мүшесі екеуін де көреді, клубсыз оқырман
          тек Oqyrman жаңалықтарын — бұрын ол бұл жерде ештеңе көрмейтін. */}
      <NewsFeed items={news} showAll />
    </div>
  );
}
