"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, BookMarked, Trophy, LogOut, Shield, Target, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

interface NavbarProps {
  profile: Profile;
}

const navItems = [
  { href: "/dashboard", label: "Басты бет", mobileLabel: "Басты", icon: LayoutDashboard },
  { href: "/clubs", label: "Клубтар", mobileLabel: "Клубтар", icon: Users },
  // Ортадағы негізгі әрекет — ерекшеленіп тұрады
  { href: "/reading-plan", label: "Күнделікті оқу", mobileLabel: "Оқу", icon: Target, primary: true },
  { href: "/tracker", label: "Трекер", mobileLabel: "Трекер", icon: BookMarked },
  { href: "/rating", label: "Рейтиң", mobileLabel: "Рейтиң", icon: Trophy },
];

export default function Navbar({ profile }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    // Жазылым әдейі сақталады: шыққан адам еске салуды алып тұрып,
    // хабарландыру арқылы қайта оралады. Өшіру — бөлек әрекет, ол
    // дашбордтағы «Хабарландыру қосылған» батырмасы арқылы жасалады.
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
    toast.success("Шықтыңыз");
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col border-r border-cream-line bg-white lg:flex">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2.5 border-b border-cream-line px-5">
          <Image src="/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
          <span className="font-serif text-lg text-primary-900">Oqyrman</span>
        </div>

        {/* Nav links */}
        <nav data-tour="nav" className="flex-1 space-y-1 p-3">
          {navItems.map(({ href, label, icon: Icon, primary }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  active
                    ? "bg-primary-50 font-semibold text-primary-700"
                    : primary
                      ? "font-semibold text-primary-600 hover:bg-primary-50"
                      : "font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}

          {profile.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                pathname.startsWith("/admin")
                  ? "bg-primary-50 text-primary-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <Shield size={18} />
              Админ
            </Link>
          )}
        </nav>

        {/* User info */}
        <div className="border-t border-cream-line p-3">
          <Link href="/profile" className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-gray-50 transition">
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-semibold text-sm overflow-hidden">
              {profile.avatar_url ? (
                <Image src={profile.avatar_url} alt={profile.name || ""} fill className="object-cover" sizes="32px" />
              ) : (
                (profile.name || profile.email).charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">
                {profile.name || "Пайдаланушы"}
              </p>
              <p className="truncate text-xs text-gray-500">
                {profile.role === "admin" ? "Админ" : profile.role === "facilitator" ? "Жүргізуші" : "Оқырман"}
              </p>
            </div>
            <Settings size={14} className="shrink-0 text-gray-400" />
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-600 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={16} />
            Шығу
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-cream-line bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <Image src="/icon-192.png" alt="" width={28} height={28} className="h-7 w-7 rounded-lg" />
          <span className="font-serif text-lg text-primary-900">Oqyrman</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/profile" className="relative flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-semibold text-sm overflow-hidden">
            {profile.avatar_url ? (
              <Image src={profile.avatar_url} alt={profile.name || ""} fill className="object-cover" sizes="32px" />
            ) : (
              (profile.name || profile.email).charAt(0).toUpperCase()
            )}
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-gray-600 hover:bg-gray-100"
          >
            <LogOut size={14} />
            Шығу
          </button>
        </div>
      </header>

      {/* Mobile bottom nav */}
      <nav data-tour="nav" className="fixed inset-x-0 bottom-0 z-30 flex flex-col border-t border-cream-line bg-white lg:hidden">
        <div className="flex items-end">
          {navItems.map(({ href, mobileLabel, icon: Icon, primary }) => {
            const active = pathname.startsWith(href);

            // Ортадағы негізгі батырма — көтеріңкі дөңгелек
            if (primary) {
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-1 flex-col items-center gap-1 pb-2 text-xs font-medium"
                >
                  <span
                    className={cn(
                      "-mt-6 flex h-14 w-14 items-center justify-center rounded-full ring-4 ring-white transition",
                      // Әрдайым қою жасыл, ішінде алтын белгі — эмблемадағыдай
                      active
                        ? "bg-primary-700 text-gold-400 shadow-lg shadow-primary-700/40"
                        : "bg-primary-700 text-gold-400 shadow-md shadow-primary-700/25"
                    )}
                  >
                    <Icon size={24} />
                  </span>
                  <span
                    className={cn(
                      "text-[10px]",
                      active ? "font-bold text-primary-700" : "font-semibold text-primary-700"
                    )}
                  >
                    {mobileLabel}
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium transition",
                  active ? "text-primary-600" : "text-gray-500"
                )}
              >
                <Icon size={20} />
                <span className="text-[10px]">{mobileLabel}</span>
              </Link>
            );
          })}
          {profile.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium transition",
                pathname.startsWith("/admin") ? "text-primary-600" : "text-gray-500"
              )}
            >
              <Shield size={20} />
              <span className="text-[10px]">Админ</span>
            </Link>
          )}
        </div>
        <div className="safe-bottom" />
      </nav>
    </>
  );
}
