"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Bot,
  CheckCheck,
  Circle,
  Clock3,
  ExternalLink,
  Filter,
  Medal,
  Sparkles,
  TrendingUp,
  UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  EmptyState,
  PageIntro,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import { formatDate } from "@/lib/theme";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  relatedId?: string;
  read: boolean;
  createdAt: string;
}

type FilterValue = "all" | "unread" | "help" | "progress" | "achievements";

const filterOptions: Array<{ value: FilterValue; label: string }> = [
  { value: "all", label: "All activity" },
  { value: "unread", label: "Unread" },
  { value: "help", label: "Help offers" },
  { value: "progress", label: "Request progress" },
  { value: "achievements", label: "Trust & badges" },
];

const cardMotion = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -14 },
};

function getNotificationMeta(type: string) {
  switch (type) {
    case "offer_help":
      return {
        label: "Help offer",
        tone: "border-cyan-400/25 bg-cyan-400/10 text-cyan-100",
        iconTone: "bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-400/25",
        Icon: UserRoundPlus,
      };
    case "request_solved":
      return {
        label: "Solved",
        tone: "border-emerald-400/25 bg-emerald-400/10 text-emerald-100",
        iconTone: "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/25",
        Icon: CheckCheck,
      };
    case "request_created":
      return {
        label: "New request",
        tone: "border-violet-400/25 bg-violet-400/10 text-violet-100",
        iconTone: "bg-violet-400/15 text-violet-200 ring-1 ring-violet-400/25",
        Icon: Bell,
      };
    case "trust_score_update":
      return {
        label: "Trust update",
        tone: "border-sky-400/25 bg-sky-400/10 text-sky-100",
        iconTone: "bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/25",
        Icon: TrendingUp,
      };
    case "badge_earned":
      return {
        label: "Badge earned",
        tone: "border-amber-400/25 bg-amber-400/10 text-amber-100",
        iconTone: "bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/25",
        Icon: Medal,
      };
    case "insight":
      return {
        label: "AI insight",
        tone: "border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-100",
        iconTone: "bg-fuchsia-400/15 text-fuchsia-200 ring-1 ring-fuchsia-400/25",
        Icon: Bot,
      };
    default:
      return {
        label: "Notification",
        tone: "border-slate-400/25 bg-slate-400/10 text-slate-100",
        iconTone: "bg-slate-400/15 text-slate-200 ring-1 ring-slate-400/20",
        Icon: Bell,
      };
  }
}

function getFilterGroup(type: string): Exclude<FilterValue, "all" | "unread"> {
  if (type === "offer_help") return "help";
  if (type === "request_created" || type === "request_solved") return "progress";
  return "achievements";
}

function getNotificationHref(notification: Notification) {
  if (notification.relatedId && (notification.type === "offer_help" || notification.type === "request_solved")) {
    return `/request/${notification.relatedId}`;
  }

  if (notification.type === "insight") {
    return "/ai-center";
  }

  if (notification.type === "badge_earned" || notification.type === "trust_score_update") {
    return "/profile";
  }

  return "/my-requests";
}

function getDayGroupLabel(value: string) {
  const today = new Date();
  const date = new Date(value);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayDiff = Math.round((todayStart - dateStart) / 86400000);

  if (dayDiff <= 0) return "Today";
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff <= 7) return "This week";
  return "Earlier";
}

export default function NotificationsPage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = getStoredUser();

    if (!token || !storedUser) {
      router.push("/login");
      return;
    }

    setUser(storedUser);
    fetchNotifications();
  }, [router]);

  async function fetchNotifications() {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to load notifications");
      }

      const data = await response.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      toast.error("Notifications load nahi ho sakin");
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(notificationId: string, showToast = true) {
    const target = notifications.find((item) => item._id === notificationId);
    if (!target || target.read) {
      return;
    }

    setBusyId(notificationId);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/notifications", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ notificationId }),
      });

      if (!response.ok) {
        throw new Error("Failed to update notification");
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification._id === notificationId ? { ...notification, read: true } : notification
        )
      );
      setUnreadCount((current) => Math.max(0, current - 1));

      if (showToast) {
        toast.success("Notification marked as read");
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      toast.error("Notification update nahi ho saki");
    } finally {
      setBusyId(null);
    }
  }

  async function markAllAsRead() {
    if (!unreadCount) {
      return;
    }

    setMarkingAll(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/notifications", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ markAll: true }),
      });

      if (!response.ok) {
        throw new Error("Failed to update notifications");
      }

      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
      setUnreadCount(0);
      toast.success("Sab notifications mark as read ho gayin");
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      toast.error("Sab notifications update nahi ho sakin");
    } finally {
      setMarkingAll(false);
    }
  }

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      if (activeFilter === "all") return true;
      if (activeFilter === "unread") return !notification.read;
      return getFilterGroup(notification.type) === activeFilter;
    });
  }, [activeFilter, notifications]);

  const groupedNotifications = useMemo(() => {
    return filteredNotifications.reduce<Record<string, Notification[]>>((groups, notification) => {
      const key = getDayGroupLabel(notification.createdAt);
      groups[key] ??= [];
      groups[key].push(notification);
      return groups;
    }, {});
  }, [filteredNotifications]);

  const summary = useMemo(() => {
    const helpOffers = notifications.filter((item) => item.type === "offer_help").length;
    const solved = notifications.filter((item) => item.type === "request_solved").length;
    const achievements = notifications.filter(
      (item) => item.type === "trust_score_update" || item.type === "badge_earned" || item.type === "insight"
    ).length;

    return [
      {
        label: "Unread",
        value: unreadCount,
        detail: unreadCount ? "Fresh updates waiting" : "Inbox is clear",
        icon: Bell,
        tone: "text-violet-100 bg-violet-400/12 ring-violet-400/25",
      },
      {
        label: "Help offers",
        value: helpOffers,
        detail: "Community responses received",
        icon: UserRoundPlus,
        tone: "text-cyan-100 bg-cyan-400/12 ring-cyan-400/25",
      },
      {
        label: "Solved",
        value: solved,
        detail: "Requests closed successfully",
        icon: CheckCheck,
        tone: "text-emerald-100 bg-emerald-400/12 ring-emerald-400/25",
      },
      {
        label: "Signals",
        value: achievements,
        detail: "Badges, AI insights, trust updates",
        icon: Sparkles,
        tone: "text-amber-100 bg-amber-400/12 ring-amber-400/25",
      },
    ];
  }, [notifications, unreadCount]);

  if (loading || !user) {
    return <AppSpinner label="Loading your notification center..." />;
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Notifications"
            title="Everything happening around your HelpHive activity"
            description="Track help offers, request progress, badge moments, and AI-generated insights in one focused inbox."
            actions={
              <>
                <SecondaryButton
                  onClick={() => setActiveFilter("unread")}
                  className="gap-2"
                  disabled={!unreadCount}
                >
                  <Filter className="h-4 w-4" />
                  Focus unread
                </SecondaryButton>
                <PrimaryButton onClick={markAllAsRead} className="gap-2" disabled={!unreadCount || markingAll}>
                  <CheckCheck className="h-4 w-4" />
                  {markingAll ? "Updating..." : "Mark all read"}
                </PrimaryButton>
              </>
            }
          />

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {summary.map((item) => {
              const Icon = item.icon;
              return (
                <SurfaceCard key={item.label} className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">{item.label}</p>
                      <p className="mt-4 text-3xl font-semibold text-slate-50">{item.value}</p>
                      <p className="mt-2 text-sm text-slate-300">{item.detail}</p>
                    </div>
                    <div className={`rounded-2xl p-3 ring-1 ${item.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <SurfaceCard className="overflow-hidden p-6">
              <div className="flex flex-col gap-4 border-b border-white/8 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Inbox view</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-50">Recent updates</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {filterOptions.map((option) => {
                    const active = activeFilter === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setActiveFilter(option.value)}
                        className={`rounded-full px-4 py-2 text-sm ${
                          active
                            ? "bg-violet-500 text-white shadow-lg shadow-violet-950/30"
                            : "border border-white/8 bg-slate-900/70 text-slate-300 hover:border-violet-400/35 hover:text-white"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 space-y-6">
                {filteredNotifications.length === 0 ? (
                  <EmptyState
                    title="No notifications in this view"
                    description="Try another filter or keep contributing in the community. Fresh updates will appear here with the same activity rhythm as the rest of your workspace."
                    action={
                      <Link href="/explore">
                        <PrimaryButton className="gap-2">
                          Explore requests
                          <ExternalLink className="h-4 w-4" />
                        </PrimaryButton>
                      </Link>
                    }
                  />
                ) : (
                  Object.entries(groupedNotifications).map(([group, items]) => (
                    <div key={group}>
                      <div className="mb-3 flex items-center gap-3">
                        <div className="h-px flex-1 bg-white/8" />
                        <span className="text-xs uppercase tracking-[0.28em] text-slate-400">{group}</span>
                        <div className="h-px flex-1 bg-white/8" />
                      </div>

                      <motion.div layout className="space-y-3">
                        <AnimatePresence initial={false}>
                          {items.map((notification, index) => {
                            const meta = getNotificationMeta(notification.type);
                            const Icon = meta.Icon;

                            return (
                              <motion.article
                                key={notification._id}
                                layout
                                {...cardMotion}
                                transition={{ duration: 0.26, delay: index * 0.04 }}
                                className={`rounded-[28px] border p-5 ${
                                  notification.read
                                    ? "border-white/8 bg-slate-900/65"
                                    : "border-violet-400/25 bg-violet-500/10 shadow-[0_0_0_1px_rgba(139,92,246,0.08)]"
                                }`}
                              >
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${meta.iconTone}`}>
                                    <Icon className="h-5 w-5" />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                      <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className={`rounded-full border px-3 py-1 text-xs ${meta.tone}`}>
                                            {meta.label}
                                          </span>
                                          {!notification.read ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs text-violet-100">
                                              <Circle className="h-2.5 w-2.5 fill-current" />
                                              Unread
                                            </span>
                                          ) : null}
                                        </div>
                                        <h3 className="mt-3 text-lg font-semibold text-slate-50">{notification.title}</h3>
                                      </div>

                                      <div className="flex items-center gap-2 text-xs text-slate-400">
                                        <Clock3 className="h-3.5 w-3.5" />
                                        {formatDate(notification.createdAt)}
                                      </div>
                                    </div>

                                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
                                      {notification.message}
                                    </p>

                                    <div className="mt-5 flex flex-wrap gap-3">
                                      <Link
                                        href={getNotificationHref(notification)}
                                        onClick={() => {
                                          if (!notification.read) {
                                            void markAsRead(notification._id, false);
                                          }
                                        }}
                                        className="inline-flex items-center gap-2 rounded-2xl border border-white/8 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 hover:border-violet-400/35 hover:text-white"
                                      >
                                        Open related page
                                        <ExternalLink className="h-4 w-4" />
                                      </Link>

                                      {!notification.read ? (
                                        <button
                                          type="button"
                                          onClick={() => void markAsRead(notification._id)}
                                          disabled={busyId === notification._id}
                                          className="inline-flex items-center gap-2 rounded-2xl bg-violet-500 px-4 py-2.5 text-sm text-white hover:bg-violet-400 disabled:opacity-60"
                                        >
                                          <CheckCheck className="h-4 w-4" />
                                          {busyId === notification._id ? "Updating..." : "Mark as read"}
                                        </button>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              </motion.article>
                            );
                          })}
                        </AnimatePresence>
                      </motion.div>
                    </div>
                  ))
                )}
              </div>
            </SurfaceCard>

            <div className="space-y-6">
              <SurfaceCard className="surface-grid p-6">
                <p className="text-xs uppercase tracking-[0.28em] text-violet-300/80">Attention flow</p>
                <h3 className="mt-3 text-2xl font-semibold text-slate-50">Stay on top of what matters</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  Unread updates stay visually elevated so new activity stands out without breaking the project&apos;s calm dark theme.
                </p>

                <div className="mt-6 space-y-3">
                  {[
                    `${unreadCount} unread update${unreadCount === 1 ? "" : "s"} waiting`,
                    `${filteredNotifications.length} item${filteredNotifications.length === 1 ? "" : "s"} in the current view`,
                    `${notifications.length} total notification${notifications.length === 1 ? "" : "s"} in your inbox`,
                  ].map((line) => (
                    <div
                      key={line}
                      className="rounded-2xl border border-white/8 bg-slate-950/45 px-4 py-3 text-sm text-slate-200"
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </SurfaceCard>

              <SurfaceCard className="p-6">
                <div className="flex items-center gap-3 text-cyan-100">
                  <Sparkles className="h-5 w-5" />
                  <p className="text-sm uppercase tracking-[0.28em] text-cyan-200/80">Quick destinations</p>
                </div>

                <div className="mt-5 space-y-3">
                  {[
                    { href: "/my-requests", label: "Review your active requests", icon: Bell },
                    { href: "/explore", label: "Jump into the community feed", icon: UserRoundPlus },
                    { href: "/ai-center", label: "Open AI insights center", icon: Bot },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-900/75 px-4 py-4 text-sm text-slate-100 hover:border-violet-400/35"
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4 text-violet-200" />
                          {item.label}
                        </span>
                        <ExternalLink className="h-4 w-4 text-slate-400" />
                      </Link>
                    );
                  })}
                </div>
              </SurfaceCard>
            </div>
          </div>
        </PageSection>
      </div>
    </div>
  );
}
