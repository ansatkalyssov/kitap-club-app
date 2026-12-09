import { createServerClient, combineChunks, stringFromBase64URL } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isValidAdminCookie } from "@/lib/adminAuth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin маршруттары — cookie арқылы тексеріледі, Supabase талап етілмейді
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin-login") {
      return NextResponse.next({ request });
    }
    const adminCookie = request.cookies.get("admin_session")?.value;
    if (!isValidAdminCookie(adminCookie)) {
      return NextResponse.redirect(new URL("/admin-login", request.url));
    }
    return NextResponse.next({ request });
  }

  // /api және /auth — Supabase-ке мүлдем тиіспейміз.
  // /api маршруттары өз авторизациясын өзі жасайды (push-send CRON_SECRET
  // тексереді, push-subscribe getUser() шақырады), ал /auth/callback
  // сессияны өзі орнатады — оған араласу ағынды бұзады.
  if (pathname.startsWith("/api") || pathname.startsWith("/auth")) {
    return NextResponse.next({ request });
  }

  // Сайттың ішінде бет ауысқанда (Next.js-тің RSC сұраулары) Сеулдегі
  // Supabase-ке getUser() жібермейміз: middleware оқырманға жақын
  // Франкфуртта жүреді де, бұл сұрау әр бет ауысуына 0,3–0,8 с қосатын.
  // Тек cookie-дегі токеннің мерзімін қараймыз — қолтаңбасын тексермейміз.
  // Бұл қауіпсіз: (app)/layout.tsx адамды Supabase арқылы бәрібір
  // тексереді, кірмеген болса /login-ге жібереді.
  // Токен жоқ, оқылмады немесе 2 минуттан аз қалса — төмендегі бұрынғы
  // жол жүреді, сонда getUser() токенді жаңартады. Беттің толық жүктелуі
  // (RSC емес) де әрдайым бұрынғы жолмен жүреді.
  if (request.headers.get("rsc") === "1") {
    const expiresAt = await readSessionExpiry(request);
    if (expiresAt && expiresAt - Date.now() / 1000 > 120) {
      return NextResponse.next({ request });
    }
  }

  // Ашық беттер: кірмеген адам да көре алады.
  const isPublic =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/ornatu" ||
    /^\/clubs\/[^/]+$/.test(pathname) ||
    /^\/c\/[^/]+$/.test(pathname);

  // Ашық болса да Supabase клиентін жасаймыз. Себебі токенді жаңартатын
  // жалғыз орын — осы. Бұрын ашық беттер клиентсіз өтетін де, адам бас
  // беттен немесе клуб бетінен кірсе, токен жаңармай ескіріп қалатын.
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Бұл шақыру екі жұмыс істейді: токенді тексереді және мерзімі
  // жақындаса жаңартады. Жаңа cookie жоғарыдағы setAll арқылы
  // supabaseResponse ішіне жазылады.
  //
  // getClaims()-ке ауыстырып көргенбіз (d88b2b3), бірақ одан кейін кірген
  // оқырмандарда беттер мүлдем ашылмай қалды. Себебі анықталғанша
  // бұрынғы, жұмыс істеген getUser() қайтарылды.
  const { data: { user } } = await supabase.auth.getUser();

  // Safari (iOS) JavaScript арқылы жазылған cookie-дің мерзімін 7 күнмен
  // шектейді (ITP). Supabase-тің браузер клиенті токенді жаңартқанда
  // cookie-ді дәл солай — document.cookie арқылы жазады. Сондықтан адам
  // қолданбаны бір апта ашпаса, cookie өшіп, сессия ұшып кетеді.
  //
  // HTTP Set-Cookie арқылы жазылған cookie бұл шектеуге түспейді. Сол үшін
  // әр сұраныста auth cookie-лерін серверден қайта жазып, мерзімін
  // жаңартып отырамыз.
  if (user) {
    const already = new Set(supabaseResponse.cookies.getAll().map((c) => c.name));
    for (const c of request.cookies.getAll()) {
      if (already.has(c.name)) continue;
      if (!/^sb-.+-auth-token(\.\d+)?$/.test(c.name)) continue;
      supabaseResponse.cookies.set(c.name, c.value, {
        path: "/",
        sameSite: "lax",
        httpOnly: false,
        secure: request.nextUrl.protocol === "https:",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
  }

  if (!user && !isPublic) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

/**
 * Supabase сессиясы cookie-ден оқылып, access token-нің мерзімі
 * (expires_at, секунд) қайтарылады. Оқу Supabase-тің өз көмекшілерімен
 * жасалады: cookie бірнеше бөлікке (.0, .1…) бөлінуі және "base64-"
 * деп басталуы мүмкін. Бір нәрсе дұрыс болмаса — null.
 */
async function readSessionExpiry(request: NextRequest): Promise<number | null> {
  try {
    const names = request.cookies.getAll().map((c) => c.name);
    const key = names
      .map((n) => n.match(/^(sb-.+-auth-token)(\.\d+)?$/)?.[1])
      .find(Boolean);
    if (!key) return null;

    const raw = await combineChunks(key, (name) => request.cookies.get(name)?.value);
    if (!raw) return null;

    const json = raw.startsWith("base64-")
      ? stringFromBase64URL(raw.slice("base64-".length))
      : raw;
    const session = JSON.parse(json);
    const exp = Number(session?.expires_at);
    return session?.access_token && Number.isFinite(exp) ? exp : null;
  } catch {
    return null;
  }
}

export const config = {
  matcher: [
    // manifest.json мен sw.js — кірмеген адамға да қолжетімді болуы керек,
    // әйтпесе PWA орнатылмайды және service worker тіркелмейді.
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
