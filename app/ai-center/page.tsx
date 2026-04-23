"use client";

import { Bot, Flame, Radar, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  EmptyState,
  MetricCard,
  PageIntro,
  PageSection,
  SurfaceCard,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import { getUrgencyTone } from "@/lib/theme";

interface Stats {
  totalRequests: number;
  openRequests: number;
  solvedRequests: number;
  totalHelpers: number;
  avgTrustScore: number;
  trendingCategory: string;
  highUrgencyCount: number;
  mediumUrgencyCount: number;
  lowUrgencyCount: number;
}

interface TopHelper {
  name: string;
  contributions: number;
  trustScore: number;
}

interface Recommendation {
  title: string;
  description: string;
  priority: string;
}

interface UrgentRequest {
  _id: string;
  title: string;
  description: string;
  category: string;
  urgency: string;
}

export default function AICenterPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [topHelpers, setTopHelpers] = useState<TopHelper[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [urgentRequests, setUrgentRequests] = useState<UrgentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userData) setUser(JSON.parse(userData));
    fetchAIInsights();
  }, [router]);

  const fetchAIInsights = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/ai/insights", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
        setTopHelpers(data.topHelpers || []);
        setRecommendations(data.aiRecommendations || []);
        setUrgentRequests(data.urgentRequests || []);
      }
    } catch (error) {
      console.error("Error fetching AI insights:", error);
      toast.error("Unable to load AI insights");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (!user) return <AppSpinner label="Loading AI center..." />;

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="AI Center"
            title="See what HelpHive intelligence is noticing across the platform."
            description="Monitor patterns, urgent requests, and recommendations without leaving the app."
          />

          {loading ? (
            <AppSpinner label="Analyzing platform activity..." />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Trending Category" value={stats?.trendingCategory || "None"} meta="Most requested support area" />
                <MetricCard label="High Urgency" value={stats?.highUrgencyCount || 0} meta="Requests needing immediate help" />
                <MetricCard label="Active Helpers" value={stats?.totalHelpers || 0} meta="People currently contributing" />
                <MetricCard label="Avg Trust" value={`${stats?.avgTrustScore || 0}%`} meta="Community-wide trust signal" />
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <SurfaceCard className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-violet-500/15 p-3 text-violet-100">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Recommendations</p>
                      <h2 className="mt-1 text-xl font-semibold text-slate-50">AI priority queue</h2>
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    {recommendations.length === 0 ? (
                      <EmptyState
                        title="No recommendations right now"
                        description="As the platform gathers more activity, priority insights will appear here."
                      />
                    ) : (
                      recommendations.map((recommendation, index) => (
                        <div
                          key={`${recommendation.title}-${index}`}
                          className="rounded-3xl border border-white/8 bg-slate-900/70 p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-semibold text-slate-50">{recommendation.title}</h3>
                              <p className="mt-2 text-sm leading-7 text-slate-300">{recommendation.description}</p>
                            </div>
                            <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-100">
                              {recommendation.priority}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </SurfaceCard>

                <div className="space-y-6">
                  <SurfaceCard className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-rose-500/12 p-3 text-rose-100">
                        <Flame className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Urgent Requests</p>
                        <h2 className="mt-1 text-xl font-semibold text-slate-50">Need attention now</h2>
                      </div>
                    </div>
                    <div className="mt-6 space-y-3">
                      {urgentRequests.length === 0 ? (
                        <p className="text-sm text-slate-400">No urgent requests at the moment.</p>
                      ) : (
                        urgentRequests.map((request) => (
                          <Link
                            key={request._id}
                            href={`/request/${request._id}`}
                            className="block rounded-3xl border border-white/8 bg-slate-900/70 p-4 hover:border-violet-400/30"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className={`rounded-full border px-3 py-1 text-xs ${getUrgencyTone(request.urgency)}`}>
                                {request.urgency}
                              </span>
                              <span className="text-xs text-slate-500">{request.category}</span>
                            </div>
                            <h3 className="mt-4 text-lg font-semibold text-slate-50">{request.title}</h3>
                            <p className="mt-2 text-sm leading-7 text-slate-300">{request.description}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  </SurfaceCard>

                  <SurfaceCard className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-cyan-500/12 p-3 text-cyan-100">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Top Helpers</p>
                        <h2 className="mt-1 text-xl font-semibold text-slate-50">Community momentum</h2>
                      </div>
                    </div>
                    <div className="mt-6 space-y-3">
                      {topHelpers.length === 0 ? (
                        <p className="text-sm text-slate-400">No helper activity yet.</p>
                      ) : (
                        topHelpers.map((helper, index) => (
                          <div
                            key={`${helper.name}-${index}`}
                            className="flex items-center justify-between rounded-3xl border border-white/8 bg-slate-900/70 p-4"
                          >
                            <div>
                              <p className="font-medium text-slate-100">{helper.name}</p>
                              <p className="text-sm text-slate-400">{helper.contributions} contributions</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Trust</p>
                              <p className="text-lg font-semibold text-violet-100">{helper.trustScore}%</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </SurfaceCard>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <SurfaceCard className="p-6">
                  <div className="flex items-center gap-3 text-cyan-100">
                    <Radar className="h-5 w-5" />
                    <span className="text-sm uppercase tracking-[0.24em] text-slate-400">Request volume</span>
                  </div>
                  <p className="mt-4 text-3xl font-semibold text-slate-50">{stats?.totalRequests || 0}</p>
                </SurfaceCard>
                <SurfaceCard className="p-6">
                  <div className="flex items-center gap-3 text-amber-100">
                    <Flame className="h-5 w-5" />
                    <span className="text-sm uppercase tracking-[0.24em] text-slate-400">Open now</span>
                  </div>
                  <p className="mt-4 text-3xl font-semibold text-slate-50">{stats?.openRequests || 0}</p>
                </SurfaceCard>
                <SurfaceCard className="p-6">
                  <div className="flex items-center gap-3 text-emerald-100">
                    <Bot className="h-5 w-5" />
                    <span className="text-sm uppercase tracking-[0.24em] text-slate-400">Solved</span>
                  </div>
                  <p className="mt-4 text-3xl font-semibold text-slate-50">{stats?.solvedRequests || 0}</p>
                </SurfaceCard>
              </div>
            </>
          )}
        </PageSection>
      </div>
    </div>
  );
}
