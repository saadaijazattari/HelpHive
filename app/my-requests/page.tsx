"use client";

import { motion } from "framer-motion";
import { ArrowRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  EmptyState,
  Modal,
  PageIntro,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import {
  formatDate,
  getCategoryTone,
  getStatusTone,
  getUrgencyTone,
} from "@/lib/theme";

interface Helper {
  userId: string;
  userName: string;
  helpContent: string;
  offeredAt: string;
}

interface Request {
  _id: string;
  title: string;
  description: string;
  tags: string[];
  category: string;
  urgency: string;
  status: string;
  requesterId: string;
  requesterName: string;
  requesterLocation: string;
  helpers: Helper[];
  helperCount: number;
  createdAt: string;
}

export default function MyRequestsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [myRequests, setMyRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Request | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userData) setUser(JSON.parse(userData));
  }, [router]);

  const fetchMyRequests = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/requests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const allRequests = (data?.requests ?? []).map((request: any) => ({
        ...request,
        helpers: request.helpers || [],
        helperCount: request.helpers?.length || 0,
      }));
      setMyRequests(allRequests.filter((request: Request) => request.requesterId === user?._id));
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Unable to load your requests");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchMyRequests();
  }, [fetchMyRequests, user]);

  const handleDeleteRequest = async () => {
    if (!pendingDelete) return;

    setDeleting(pendingDelete._id);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/requests/${pendingDelete._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete request");
      }

      setMyRequests((current) => current.filter((request) => request._id !== pendingDelete._id));
      toast.success("Request deleted successfully");
      setPendingDelete(null);
    } catch (error: any) {
      toast.error(error.message || "Unable to delete request");
    } finally {
      setDeleting(null);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (!user) {
    return <AppSpinner label="Loading your requests..." />;
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="My Requests"
            title="Track the requests you have already shared."
            description="See status changes, helper replies, and remove outdated requests when they are no longer needed."
            actions={
              <Link href="/create-request">
                <PrimaryButton>Create new request</PrimaryButton>
              </Link>
            }
          />

          {loading ? (
            <AppSpinner label="Loading your requests..." />
          ) : myRequests.length === 0 ? (
            <EmptyState
              title="You have not created a request yet"
              description="Once you publish a help request, it will appear here with live helper updates."
              action={
                <Link href="/create-request" className="text-sm text-violet-200 hover:text-white">
                  Create your first request
                </Link>
              }
            />
          ) : (
            <div className="space-y-5">
              {myRequests.map((request, index) => (
                <motion.div
                  key={request._id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <SurfaceCard className="overflow-hidden">
                    <div className="border-b border-white/8 p-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-3 py-1 text-xs ${getCategoryTone(request.category)}`}>
                          {request.category}
                        </span>
                        <span className={`rounded-full border px-3 py-1 text-xs ${getUrgencyTone(request.urgency)}`}>
                          {request.urgency}
                        </span>
                        <span className={`rounded-full border px-3 py-1 text-xs ${getStatusTone(request.status)}`}>
                          {request.status}
                        </span>
                        <span className="ml-auto text-xs uppercase tracking-[0.24em] text-slate-500">
                          {formatDate(request.createdAt)}
                        </span>
                      </div>

                      <h2 className="mt-5 text-2xl font-semibold text-slate-50">{request.title}</h2>
                      <p className="mt-3 text-sm leading-7 text-slate-300">{request.description}</p>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {request.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-white/8 bg-slate-900/70 px-3 py-1 text-xs text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4 p-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-slate-50">
                          Helper responses ({request.helpers.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(request)}
                          disabled={deleting === request._id}
                          className="inline-flex items-center gap-2 text-sm text-rose-200 hover:text-rose-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                          {deleting === request._id ? "Deleting..." : "Delete"}
                        </button>
                      </div>

                      {request.helpers.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-white/10 bg-slate-950/50 p-5 text-sm text-slate-400">
                          No one has offered help yet.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {request.helpers.map((helper) => (
                            <div
                              key={`${helper.userId}-${helper.offeredAt}`}
                              className="rounded-3xl border border-white/8 bg-slate-900/75 p-4"
                            >
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                  <p className="font-medium text-slate-100">{helper.userName}</p>
                                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                                    Offered {formatDate(helper.offeredAt)}
                                  </p>
                                </div>
                                <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-100">
                                  Helper response
                                </span>
                              </div>
                              {helper.helpContent ? (
                                <p className="mt-3 text-sm leading-7 text-slate-300">{helper.helpContent}</p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end">
                        <Link
                          href={`/request/${request._id}`}
                          className="inline-flex items-center gap-2 text-sm text-violet-200 hover:text-white"
                        >
                          View details
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </SurfaceCard>
                </motion.div>
              ))}
            </div>
          )}
        </PageSection>
      </div>

      <Modal
        open={!!pendingDelete}
        title="Delete request"
        description={
          pendingDelete
            ? `This will permanently remove "${pendingDelete.title}" from HelpHive.`
            : undefined
        }
        onClose={() => setPendingDelete(null)}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <PrimaryButton
            type="button"
            onClick={handleDeleteRequest}
            disabled={deleting === pendingDelete?._id}
            className="flex-1 bg-rose-500 hover:bg-rose-400"
          >
            {deleting === pendingDelete?._id ? "Deleting..." : "Delete request"}
          </PrimaryButton>
          <SecondaryButton type="button" onClick={() => setPendingDelete(null)} className="flex-1">
            Cancel
          </SecondaryButton>
        </div>
      </Modal>
    </div>
  );
}
