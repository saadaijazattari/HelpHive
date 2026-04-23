"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Bot,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Medal,
  Menu,
  Plus,
  Settings,
  UserCircle2,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getInitials } from "@/lib/theme";

interface NavbarProps {
  user: {
    name: string;
    role: string;
  } | null;
  onLogout: () => void;
}

const primaryLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/create-request", label: "Create", icon: Plus },
];

const secondaryLinks = [
  { href: "/leaderboard", label: "Leaderboard", icon: Medal },
  { href: "/ai-center", label: "AI Center", icon: Bot },
  { href: "/my-requests", label: "My Requests", icon: LayoutDashboard },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: UserCircle2 },
];

export default function Navbar({ user, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDesktopDropdownOpen, setIsDesktopDropdownOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const response = await fetch("/api/notifications?unreadOnly=true", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        setUnreadCount(data.unreadCount || 0);
      } catch (error) {
        console.error("Error fetching unread count:", error);
      }
    };

    fetchUnreadCount();
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsDesktopDropdownOpen(false);
  }, [pathname]);

  const allMobileLinks = [
    ...primaryLinks,
    ...secondaryLinks,
    ...(user?.role === "admin"
      ? [{ href: "/admin", label: "Admin", icon: Settings }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15 ring-1 ring-violet-400/30">
            <span className="text-lg font-semibold text-violet-200">HH</span>
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-50">HelpHive</p>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Community support</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 lg:flex">
          {primaryLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm ${
                  active
                    ? "bg-violet-500/15 text-violet-100 ring-1 ring-violet-400/30"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDesktopDropdownOpen((value) => !value)}
              className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/80 hover:text-white"
            >
              More
              <ChevronDown className="h-4 w-4" />
            </button>

            <AnimatePresence>
              {isDesktopDropdownOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 top-full mt-3 w-72 rounded-3xl border border-white/10 bg-slate-950/95 p-3 shadow-2xl shadow-slate-950/50"
                >
                  <div className="space-y-1">
                    {secondaryLinks.map((link) => {
                      const Icon = link.icon;
                      const active = pathname === link.href;
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          className={`flex items-center justify-between rounded-2xl px-3 py-3 text-sm ${
                            active
                              ? "bg-violet-500/15 text-violet-100"
                              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-4 w-4" />
                            {link.label}
                          </span>
                          {link.href === "/notifications" && unreadCount > 0 ? (
                            <span className="rounded-full bg-violet-500 px-2 py-0.5 text-xs text-white">
                              {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}

                    {user?.role === "admin" ? (
                      <Link
                        href="/admin"
                        className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm ${
                          pathname === "/admin"
                            ? "bg-violet-500/15 text-violet-100"
                            : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                        }`}
                      >
                        <Settings className="h-4 w-4" />
                        Admin
                      </Link>
                    ) : null}
                  </div>

                  <div className="mt-3 rounded-2xl border border-white/8 bg-slate-900/80 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/15 text-sm font-semibold text-violet-100">
                        {getInitials(user?.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-50">{user?.name}</p>
                        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{user?.role}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100 hover:bg-rose-500/15"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/notifications"
            className="relative rounded-2xl border border-white/8 bg-slate-900/70 p-3 text-slate-200 hover:border-violet-400/30 hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 rounded-full bg-violet-500 px-1.5 text-[10px] text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/8 bg-slate-900/70 text-sm font-semibold text-slate-100">
            {getInitials(user?.name)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsMenuOpen((value) => !value)}
          className="inline-flex rounded-2xl border border-white/8 bg-slate-900/70 p-3 text-slate-200 lg:hidden"
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {isMenuOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-white/8 lg:hidden"
          >
            <div className="space-y-2 px-4 py-4 sm:px-6">
              {allMobileLinks.map((link) => {
                const Icon = link.icon;
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm ${
                      active
                        ? "bg-violet-500/15 text-violet-100"
                        : "bg-slate-900/75 text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </span>
                    {link.href === "/notifications" && unreadCount > 0 ? (
                      <span className="rounded-full bg-violet-500 px-2 py-0.5 text-xs text-white">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
