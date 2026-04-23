"use client";

import { ArrowRight, MapPin, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  MetricCard,
  PageIntro,
  PageSection,
  PrimaryButton,
  SurfaceCard,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import { formatDate, getStatusTone } from "@/lib/theme";

interface DashboardRequest {
  _id: string;
  title: string;
  status: string;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [recentRequests, setRecentRequests] = useState<DashboardRequest[]>([]);

  async function fetchRecentRequests(userId: string) {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/requests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const userRequests = (data?.requests ?? []).filter(
        (request: { requesterId: string }) => request.requesterId === userId
      );
      setRecentRequests(userRequests.slice(0, 4));
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Unable to load recent requests");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = getStoredUser();

    if (!token || !storedUser) {
      router.push("/login");
      return;
    }

    fetchRecentRequests(storedUser._id).then(() => {
      setUser(storedUser);
    });
  }, [router]);

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (loading || !user) {
    return <AppSpinner label="Loading your HelpHive dashboard..." />;
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Dashboard"
            title={`Welcome back, ${user.name}`}
            description="Track your requests, measure trust, and move quickly between asking for help and supporting others."
            actions={
              <>
                <Link href="/create-request">
                  <PrimaryButton className="gap-2">
                    Create request
                    <ArrowRight className="h-4 w-4" />
                  </PrimaryButton>
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-medium text-slate-100 hover:border-violet-400/40 hover:bg-slate-800"
                >
                  Explore feed
                </Link>
              </>
            }
          />

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Trust Score" value={`${user.trustScore || 0}%`} meta="Your current reputation signal" />
            <MetricCard label="Contributions" value={user.contributions || 0} meta="Actions completed in the community" />
            <MetricCard label="Skills" value={user.skills?.length || 0} meta="Expertise areas on your profile" />
            <MetricCard
              label="Location"
              value={<span className="text-xl">{user.location || "Not set"}</span>}
              meta="Used for context and discovery"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <SurfaceCard className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Recent activity</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-50">Your latest requests</h2>
                </div>
                <Link href="/my-requests" className="text-sm text-violet-200 hover:text-white">
                  View all
                </Link>
              </div>

              <div className="mt-6 space-y-4">
                {recentRequests.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-white/10 bg-slate-950/50 p-8 text-center">
                    <p className="text-lg font-medium text-slate-100">No requests yet</p>
                    <p className="mt-2 text-sm text-slate-400">Start by publishing your first help request.</p>
                    <Link href="/create-request" className="mt-5 inline-flex text-sm text-violet-200 hover:text-white">
                      Create request
                    </Link>
                  </div>
                ) : (
                  recentRequests.map((request) => (
                    <div key={request._id} className="rounded-3xl border border-white/8 bg-slate-900/75 p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className={`inline-flex rounded-full border px-3 py-1 text-xs ${getStatusTone(request.status)}`}>
                            {request.status}
                          </div>
                          <h3 className="mt-4 text-lg font-semibold text-slate-50">{request.title}</h3>
                          <p className="mt-2 text-sm text-slate-300">{formatDate(request.createdAt)}</p>
                        </div>
                        <Link
                          href={`/request/${request._id}`}
                          className="inline-flex items-center gap-2 text-sm text-violet-200 hover:text-white"
                        >
                          Open request
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </SurfaceCard>

            <div className="space-y-6">
              <SurfaceCard className="p-6">
                <div className="flex items-center gap-3 text-violet-100">
                  <Sparkles className="h-5 w-5" />
                  <p className="text-sm uppercase tracking-[0.28em] text-violet-200/80">Quick actions</p>
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    {
                      href: "/create-request",
                      label: "Publish a new request",
                      icon: Sparkles,
                    },
                    {
                      href: "/explore",
                      label: "Browse community help feed",
                      icon: ShieldCheck,
                    },
                    {
                      href: "/profile",
                      label: "Update profile and skills",
                      icon: Wrench,
                    },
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
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </Link>
                    );
                  })}
                </div>
              </SurfaceCard>

              <SurfaceCard className="p-6">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-200">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Profile status</p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-50">
                      {user.role === "admin" ? "Admin account" : "Community member"}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-slate-300">
                      Keep your location, skills, and interests updated so the right people can discover you.
                    </p>
                  </div>
                </div>
              </SurfaceCard>
            </div>
          </div>
        </PageSection>
      </div>
    </div>
  );
}
