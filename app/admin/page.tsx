"use client";

import { BarChart3, Shield, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  MetricCard,
  Modal,
  PageIntro,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import { getStatusTone, getUrgencyTone } from "@/lib/theme";

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  trustScore: number;
  contributions: number;
}

interface Request {
  _id: string;
  title: string;
  category: string;
  urgency: string;
  status: string;
  requesterName: string;
}

interface Analytics {
  totalUsers: number;
  totalRequests: number;
  solvedRequests: number;
  openRequests: number;
  totalHelpers: number;
  newUsersLastWeek: number;
  requestsLastWeek: number;
  solvedPercentage: number;
  categoryStats: { _id: string; count: number }[];
}

type TabType = "analytics" | "users" | "requests";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<TabType>("analytics");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<
    | { type: "user"; id: string; label: string }
    | { type: "request"; id: string; label: string }
    | null
  >(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userData) {
      const parsedUser = JSON.parse(userData);
      if (parsedUser.role !== "admin") {
        router.push("/dashboard");
        return;
      }
      setUser(parsedUser);
    }

    Promise.all([fetchAnalytics(), fetchUsers(), fetchAllRequests()]).finally(() => setLoading(false));
  }, [router]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/admin/analytics", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAnalytics(await response.json());
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Unable to load analytics");
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Unable to load users");
    }
  };

  const fetchAllRequests = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/admin/requests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Unable to load requests");
    }
  };

  const updateUserRole = async (userId: string, role: string) => {
    setUpdating(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      if (!response.ok) throw new Error("Failed to update user role");
      await fetchUsers();
      toast.success("User role updated");
    } catch (error: any) {
      toast.error(error.message || "Unable to update user role");
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;

    setUpdating(true);
    try {
      const token = localStorage.getItem("token");
      const endpoint =
        pendingDelete.type === "user"
          ? `/api/admin/users/${pendingDelete.id}`
          : `/api/admin/requests/${pendingDelete.id}`;

      const response = await fetch(endpoint, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Delete failed");

      if (pendingDelete.type === "user") {
        await fetchUsers();
        toast.success("User deleted");
      } else {
        await fetchAllRequests();
        toast.success("Request deleted");
      }
      setPendingDelete(null);
    } catch (error: any) {
      toast.error(error.message || "Unable to delete item");
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (!user || loading) return <AppSpinner label="Loading admin panel..." />;

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Admin"
            title="Manage the HelpHive platform with a cleaner control surface."
            description="Monitor analytics, review users, and moderate requests without leaving the shared product theme."
          />

          <div className="flex flex-wrap gap-3">
            {[
              { key: "analytics", label: "Analytics", icon: BarChart3 },
              { key: "users", label: "Users", icon: Users },
              { key: "requests", label: "Requests", icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as TabType)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm ${
                    active
                      ? "bg-violet-500/15 text-violet-100 ring-1 ring-violet-400/30"
                      : "border border-white/8 bg-slate-900/70 text-slate-300"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "analytics" && analytics ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Total Users" value={analytics.totalUsers} />
                <MetricCard label="Total Requests" value={analytics.totalRequests} />
                <MetricCard label="Solved Rate" value={`${analytics.solvedPercentage}%`} />
                <MetricCard label="Active Helpers" value={analytics.totalHelpers} />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <SurfaceCard className="p-6">
                  <h3 className="text-xl font-semibold text-slate-50">Recent activity</h3>
                  <div className="mt-5 space-y-3 text-sm text-slate-300">
                    <div className="flex justify-between">
                      <span>New users this week</span>
                      <span>+{analytics.newUsersLastWeek}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Requests this week</span>
                      <span>+{analytics.requestsLastWeek}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Open requests</span>
                      <span>{analytics.openRequests}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Solved requests</span>
                      <span>{analytics.solvedRequests}</span>
                    </div>
                  </div>
                </SurfaceCard>
                <SurfaceCard className="p-6">
                  <h3 className="text-xl font-semibold text-slate-50">Category distribution</h3>
                  <div className="mt-5 space-y-4">
                    {analytics.categoryStats.map((category) => (
                      <div key={category._id || "Other"}>
                        <div className="mb-2 flex justify-between text-sm text-slate-300">
                          <span>{category._id || "Other"}</span>
                          <span>{category.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800">
                          <div
                            className="h-2 rounded-full bg-violet-500"
                            style={{
                              width: `${analytics.totalRequests ? (category.count / analytics.totalRequests) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </SurfaceCard>
              </div>
            </div>
          ) : null}

          {activeTab === "users" ? (
            <SurfaceCard className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="border-b border-white/8 bg-slate-950/60 text-left text-xs uppercase tracking-[0.24em] text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Name</th>
                      <th className="px-5 py-4">Email</th>
                      <th className="px-5 py-4">Role</th>
                      <th className="px-5 py-4">Trust</th>
                      <th className="px-5 py-4">Contributions</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((entry) => (
                      <tr key={entry._id} className="border-b border-white/8 text-sm text-slate-300">
                        <td className="px-5 py-4 text-slate-100">{entry.name}</td>
                        <td className="px-5 py-4">{entry.email}</td>
                        <td className="px-5 py-4">
                          <select
                            value={entry.role}
                            onChange={(event) => updateUserRole(entry._id, event.target.value)}
                            disabled={updating || entry._id === user._id}
                            className="rounded-2xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-5 py-4">{entry.trustScore}%</td>
                        <td className="px-5 py-4">{entry.contributions}</td>
                        <td className="px-5 py-4">
                          {entry._id !== user._id ? (
                            <button
                              type="button"
                              onClick={() => setPendingDelete({ type: "user", id: entry._id, label: entry.name })}
                              className="inline-flex items-center gap-2 text-rose-200 hover:text-rose-100"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </button>
                          ) : (
                            <span className="text-slate-500">Current admin</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          ) : null}

          {activeTab === "requests" ? (
            <div className="space-y-4">
              {requests.map((request) => (
                <SurfaceCard key={request._id} className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-50">{request.title}</h3>
                      <p className="mt-2 text-sm text-slate-400">Requested by {request.requesterName}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-white/8 bg-slate-900/70 px-3 py-1 text-xs text-slate-300">
                        {request.category}
                      </span>
                      <span className={`rounded-full border px-3 py-1 text-xs ${getUrgencyTone(request.urgency)}`}>
                        {request.urgency}
                      </span>
                      <span className={`rounded-full border px-3 py-1 text-xs ${getStatusTone(request.status)}`}>
                        {request.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ type: "request", id: request._id, label: request.title })}
                        className="inline-flex items-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-100"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </SurfaceCard>
              ))}
            </div>
          ) : null}
        </PageSection>
      </div>

      <Modal
        open={!!pendingDelete}
        title="Confirm delete"
        description={
          pendingDelete
            ? `This will permanently remove "${pendingDelete.label}" from HelpHive.`
            : undefined
        }
        onClose={() => setPendingDelete(null)}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <PrimaryButton
            type="button"
            onClick={handleDelete}
            disabled={updating}
            className="flex-1 bg-rose-500 hover:bg-rose-400"
          >
            {updating ? "Deleting..." : "Delete"}
          </PrimaryButton>
          <SecondaryButton type="button" onClick={() => setPendingDelete(null)} className="flex-1">
            Cancel
          </SecondaryButton>
        </div>
      </Modal>
    </div>
  );
}
