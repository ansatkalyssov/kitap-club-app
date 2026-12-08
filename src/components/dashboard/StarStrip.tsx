"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Star, Trophy, Target } from "lucide-react";
import type { StarWeek } from "@/lib/stars";
import frozenStar from "./frozen-star.png";
import BrandSpiral from "@/components/ui/BrandSpiral";

/**
 * Басты беттегі тұрақтылық блогы.
 *
 * Мақсаты — қолданбаны ашқан сәтте бет тірі болып тұруы. Сол себепті
 * жанған жұлдыздарға жеті секунд сайын толқын жүгіреді, ал бүгінгі
 * жұлдыз әлі жанбаса, баяу соғып тұрады.
 *
 * Жанғанын көрсету прогресс енгізілген сәтте емес, содан кейін басты
 * бетке алғаш кіргенде болады: оқырман прогресін трекер бетінде енгізіп,
 * сол жерде қалып кетуі мүмкін — ондайда ең әдемі сәтті ешкім көрмейді.
 * Көрсеткенімізді localStorage-қа жазамыз, сондықтан күніне бір рет.
 */

const CELEBRATED_KEY = "oq_star_celebrated";

/**
 * Мыңдықтарды бөлу. toLocaleString қолданбаймыз: Node мен браузердің
 * тілдік кестелері әртүрлі болғандықтан, сервер «1 240», браузер «1,240»
 * деп жазады да, React гидратация кезінде құлайды.
 */
function formatPoints(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// Қою жасыл карточкадағы түстер: эмблемадағы алтын және бозаң сөнген жұлдыз
const GOLD = "#e9a93a";
const GREY = "rgba(255,255,255,0.16)";

interface Props {
  points: number;
  levelName: string;
  /** Оқырмандар рейтингіндегі орны. Белгісіз болса — көрсетілмейді */
  rank: number | null;
  week: StarWeek;
}

export default function StarStrip({ points, levelName, rank, week }: Props) {
  const { days, streak, freezes, hasGoal, everLit } = week;
  const today = days[days.length - 1];

  const [waveAt, setWaveAt] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const started = useRef(false);

  // Толқын: кіргенде бірден, сосын жеті секунд сайын
  useEffect(() => {
    const id = setInterval(() => setWaveAt(Date.now()), 7000);
    return () => clearInterval(id);
  }, []);

  // Бүгінгі жұлдыз жанған, бірақ оны әлі көрсетпеген болсақ — тойлаймыз
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!today.lit) return;

    let seen: string | null = null;
    try {
      seen = localStorage.getItem(CELEBRATED_KEY);
    } catch {}
    if (seen === today.date) return;

    const timer = setTimeout(() => {
      setCelebrating(true);
      try {
        localStorage.setItem(CELEBRATED_KEY, today.date);
      } catch {}
      setTimeout(() => setCelebrating(false), 900);
    }, 900);

    return () => clearTimeout(timer);
  }, [today.lit, today.date]);

  // Мәтін оқырманның нақты жағдайына қарай өзгереді. Жұлдыз екі іздің
  // кез келгенінен жанатындықтан, екеуі де аталады — әйтпесе таймермен
  // оқитын адам тек прогресс керек деп ойлап қалады.
  const message = !hasGoal
    ? "Жұлдызыңыз жануы үшін күнделікті мақсатыңызды қойып, оқу прогресіңізді енгізіңіз"
    : today.lit
      ? "Бүгінгі жұлдызыңыз жанды 👏"
      : days[days.length - 2].frozen
        ? "Кешегі жұлдызыңыз қатырылды, тізбегіңіз үзілген жоқ. Бүгін оқып, жалғастырыңыз"
        : streak > 0
          ? `${streak} күндік тізбегіңіз үзілмеуі үшін бүгін де оқыңыз`
          : !everLit
            ? "Бірінші жұлдызыңызды жағыңыз — оқып, прогресіңізді енгізіңіз"
            : "Бүгінгі жұлдызыңызды жағыңыз — оқып, прогресіңізді енгізіңіз";

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-primary-700 to-primary-900 p-5 text-white shadow-sm">
      <BrandSpiral
        className="pointer-events-none absolute -right-10 -top-12 h-56 w-56 rotate-[120deg] text-white/[0.06] blur-[2px]"
        strokeWidth={10}
      />
      <div className="relative flex items-start justify-between gap-3">
        <Link href="/profile/points" className="group">
          <p className="font-serif text-3xl leading-none text-gold-400 tabular-nums">
            {formatPoints(points)}
          </p>
          <p className="mt-1.5 text-xs text-white/75 group-hover:text-white">
            ұпай · {levelName}
          </p>
        </Link>

        {rank !== null && (
          <Link href="/rating?tab=readers" className="group text-right">
            <p className="flex items-center justify-end gap-1.5 font-serif text-2xl leading-none text-gold-400 tabular-nums">
              <Trophy size={16} className="text-gold-400" />
              {rank}
            </p>
            <p className="mt-1.5 text-xs text-white/75 group-hover:text-white">рейтиңде</p>
          </Link>
        )}
      </div>

      <div className="relative mt-4 border-t border-white/15 pt-3">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-xs text-white/75">Соңғы 7 күн</span>
          <span className="flex flex-wrap items-center justify-end gap-1.5">
            {hasGoal && freezes > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100/15 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
                <FrozenStar size={13} />
                {freezes} қатыру
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] ${
                streak > 0 ? "bg-gold-400/20 font-semibold text-gold-200" : "bg-white/10 text-white/60"
              }`}
            >
              <Star size={12} fill={streak > 0 ? GOLD : "rgba(255,255,255,0.45)"} stroke="none" />
              {streak > 0 ? `${streak} күн қатарынан` : "жұлдыз жоқ"}
            </span>
          </span>
        </div>

        <div className="flex items-end justify-between">
          {days.map((d, i) => {
            const pending = d.isToday && !d.lit;
            return (
              <div key={d.date} className="flex-1 text-center">
                <span className="relative inline-block">
                  {d.frozen ? (
                    <FrozenStar size={30} slot={26} />
                  ) : (
                    <Star
                      size={26}
                      // Бүгінгі жұлдыз — қуыс, шеті алтын: орны бос, бірақ
                      // сұр емес, жануға дайын
                      fill={d.lit ? GOLD : pending ? "none" : GREY}
                      stroke={d.lit ? GOLD : pending ? GOLD : GREY}
                      strokeWidth={pending ? 2 : 1.5}
                      className={[
                        "oq-star",
                        d.lit ? "oq-wave" : "",
                        pending ? "oq-beat" : "",
                        d.isToday && celebrating ? "oq-pop" : "",
                      ].join(" ")}
                      style={{ animationDelay: d.lit ? `${i * 0.07}s` : undefined }}
                      key={`${d.date}-${waveAt}-${celebrating}`}
                    />
                  )}
                  {d.isToday && celebrating && <Sparkles />}
                </span>
                <p
                  className={`mt-1 text-[10px] ${d.isToday ? "font-semibold text-gold-400" : "text-white/55"}`}
                >
                  {d.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative mt-4 flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5">
        <p className="flex-1 text-[13px] leading-snug text-white/90">{message}</p>
        {!hasGoal && (
          <Link
            href="/reading-plan"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gold-400 px-3 py-1.5 text-xs font-bold text-primary-900 transition hover:bg-gold-300 active:scale-95"
          >
            <Target size={13} /> Мақсат қою
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Мұздан құйылған жұлдыз: үстінде қар, астында сүңгілер.
 *
 * SVG емес, дайын сурет: мұздың жарқылы мен қардың көлемі SVG сүзгілерімен
 * сызылады, ал олар Safari-де басқаша шығуы мүмкін. Суретте жұлдыздың
 * айналасында қар мен сүңгіге орын қалдырылған (24 бірлік жұлдыз, 28
 * бірлік сурет), сондықтан кері шегініс жолақтағы орнын жай жұлдызбен
 * бірдей етеді. slot — жолақта алатын орны: жұлдыз одан үлкен болса да,
 * қатар биіктемейді.
 */
function FrozenStar({ size, slot = size }: { size: number; slot?: number }) {
  const full = Math.round((size * 28) / 24);
  const margin = (slot - full) / 2;
  return (
    <img
      src={frozenStar.src}
      alt="Қатырылған жұлдыз"
      width={full}
      height={full}
      className="oq-star max-w-none"
      style={{ margin }}
    />
  );
}

/** Жану сәтіндегі ұшқындар */
function Sparkles() {
  const dirs = [
    [-18, -15],
    [18, -15],
    [0, -23],
    [-15, 9],
    [15, 9],
  ];
  return (
    <>
      {dirs.map(([x, y], i) => (
        <Star
          key={i}
          size={9}
          fill={GOLD}
          stroke="none"
          className="oq-spark"
          style={
            {
              "--sx": `${x}px`,
              "--sy": `${y}px`,
              animationDelay: `${i * 0.03}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </>
  );
}
