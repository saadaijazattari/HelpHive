"use client";

import { motion } from "framer-motion";
import { Crown, Medal, Shield, Sparkles, Trophy } from "lucide-react";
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

interface LeaderboardUser {
  _id: string;
  name: string;
  trustScore: number;
  actualHelpOffered: number;
  actualProblemsSolved: number;
  totalImpact: number;
  skills: string[];
  location: string;
}

export default function LeaderboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [topHelpers, setTopHelpers] = useState<LeaderboardUser[]>([]);
  const [currentUserRank, setCurrentUserRank] = useState<number | null>(null);
  const [currentUserStats, setCurrentUserStats] = useState<any>(null);
  const [totalHelpers, setTotalHelpers] = useState(0);
  const [totalHelpOffered, setTotalHelpOffered] = useState(0);
  const [totalProblemsSolved, setTotalProblemsSolved] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userData) setUser(JSON.parse(userData));
    fetchLeaderboard();
  }, [router]);

  const fetchLeaderboard = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/leaderboard", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setTopHelpers(data.topHelpers || []);
      setCurrentUserRank(data.currentUserRank);
      setCurrentUserStats(data.currentUser);
      setTotalHelpers(data.totalHelpers || 0);
      setTotalHelpOffered(data.totalHelpOffered || 0);
      setTotalProblemsSolved(data.totalProblemsSolved || 0);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      toast.error("Unable to load leaderboard");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (!user) return <AppSpinner label="Loading leaderboard..." />;

  const topThreeIcons = [Crown, Trophy, Medal];

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Leaderboard"
            title="See who is creating the strongest impact across HelpHive."
            description="Rankings reflect help offered, problems solved, and trust built through real community contributions."
          />

          <div className="grid gap-4 md:grid-cols-3">
            <MetricCard label="Active Helpers" value={totalHelpers} meta="Community members contributing help" />
            <MetricCard label="Help Offered" value={totalHelpOffered} meta="Responses submitted across requests" />
            <MetricCard label="Problems Solved" value={totalProblemsSolved} meta="Requests completed by the community" />
          </div>

          {currentUserRank && currentUserStats ? (
            <SurfaceCard className="p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Your standing</p>
                  <h2 className="mt-2 text-3xl font-semibold text-slate-50">#{currentUserRank}</h2>
                </div>
                <div className="grid flex-1 gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-slate-400">Help offered</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-50">
                      {currentUserStats.actualHelpOffered || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Solved requests</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-50">
                      {currentUserStats.actualProblemsSolved || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Trust score</p>
                    <p className="mt-1 text-2xl font-semibold text-violet-100">
                      {currentUserStats.trustScore || 0}%
                    </p>
                  </div>
                </div>
              </div>
            </SurfaceCard>
          ) : null}

          {loading ? (
            <AppSpinner label="Loading leaderboard..." />
          ) : topHelpers.length === 0 ? (
            <EmptyState title="No helpers on the board yet" description="Start helping others to appear on the leaderboard." />
          ) : (
            <div className="space-y-5">
              {topHelpers.slice(0, 3).map((helper, index) => {
                const Icon = topThreeIcons[index] || Trophy;
                return (
                  <motion.div
                    key={helper._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <SurfaceCard className="p-6">
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-100">
                            <Icon className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Rank #{index + 1}</p>
                            <h2 className="mt-1 text-2xl font-semibold text-slate-50">{helper.name}</h2>
                            <p className="text-sm text-slate-400">{helper.location || "Remote"}</p>
                          </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                          <div>
                            <p className="text-sm text-slate-400">Impact</p>
                            <p className="mt-1 text-xl font-semibold text-slate-50">{helper.totalImpact}</p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-400">Helped</p>
                            <p className="mt-1 text-xl font-semibold text-slate-50">{helper.actualHelpOffered}</p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-400">Trust</p>
                            <p className="mt-1 text-xl font-semibold text-violet-100">{helper.trustScore}%</p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-2">
                        {(helper.skills || []).slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-white/8 bg-slate-900/70 px-3 py-1 text-xs text-slate-300"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </SurfaceCard>
                  </motion.div>
                );
              })}

              {topHelpers.slice(3).length > 0 ? (
                <SurfaceCard className="p-6">
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-violet-100" />
                    <h3 className="text-xl font-semibold text-slate-50">More ranked helpers</h3>
                  </div>
                  <div className="mt-5 space-y-3">
                    {topHelpers.slice(3).map((helper, index) => (
                      <div
                        key={helper._id}
                        className="flex flex-col gap-3 rounded-3xl border border-white/8 bg-slate-900/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="font-medium text-slate-100">
                            #{index + 4} {helper.name}
                          </p>
                          <p className="text-sm text-slate-400">{helper.location || "Remote"}</p>
                        </div>
                        <div className="flex gap-4 text-sm text-slate-300">
                          <span>Impact {helper.totalImpact}</span>
                          <span>Helped {helper.actualHelpOffered}</span>
                          <span>Trust {helper.trustScore}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </SurfaceCard>
              ) : null}
            </div>
          )}
        </PageSection>
      </div>
    </div>
  );
}
