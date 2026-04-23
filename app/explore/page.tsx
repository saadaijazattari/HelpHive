"use client";

import { motion } from "framer-motion";
import { ArrowRight, Search, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  EmptyState,
  InputField,
  Modal,
  PageIntro,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  SurfaceCard,
  TextareaField,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import {
  categoryOptions,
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

export default function ExplorePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [helping, setHelping] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [helpContent, setHelpContent] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    category: "All categories",
    urgency: "All",
    status: "Open",
  });

  const loaderRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, [router]);

  const fetchRequests = useCallback(
    async (page: number, isNewFilter = false) => {
      if (isNewFilter) {
        setLoading(true);
        setRequests([]);
        setCurrentPage(1);
        setHasMore(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const token = localStorage.getItem("token");
        const params = new URLSearchParams();
        params.append("page", page.toString());
        params.append("limit", "5");
        if (filters.category !== "All categories") params.append("category", filters.category);
        if (filters.urgency !== "All") params.append("urgency", filters.urgency);
        if (filters.status !== "All") params.append("status", filters.status);

        const response = await fetch(`/api/requests?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        const newRequests = (data.requests ?? []).map((request: any) => ({
          ...request,
          helpers: request.helpers || [],
          helperCount: request.helpers?.length || 0,
        }));

        setRequests((current) => (isNewFilter ? newRequests : [...current, ...newRequests]));
        setHasMore(data.hasMore);
        setCurrentPage(page);
      } catch (error) {
        console.error("Error fetching requests:", error);
        toast.error("Unable to load requests");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    if (user) {
      fetchRequests(1, true);
    }
  }, [fetchRequests, user]);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          fetchRequests(currentPage + 1);
        }
      },
      { threshold: 0.1 }
    );

    if (loaderRef.current) observerRef.current.observe(loaderRef.current);
    return () => observerRef.current?.disconnect();
  }, [currentPage, fetchRequests, hasMore, loading, loadingMore]);

  const openHelpModal = (request: Request) => {
    const alreadyHelped = request.helpers.some((helper) => helper.userId === user?._id);
    if (alreadyHelped) {
      toast.error("You already offered help on this request");
      return;
    }

    if (request.requesterId === user?._id) {
      toast.error("You cannot help your own request");
      return;
    }

    setSelectedRequest(request);
    setShowHelpModal(true);
  };

  const handleOfferHelp = async () => {
    if (!selectedRequest || !helpContent.trim()) {
      toast.error("Add a helpful response before submitting");
      return;
    }

    setHelping(true);
    try {
      const token = localStorage.getItem("token");
      const updatedHelpers = [
        ...selectedRequest.helpers,
        {
          userId: user._id,
          userName: user.name,
          helpContent,
          offeredAt: new Date(),
        },
      ];

      const response = await fetch(`/api/requests/${selectedRequest._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          helpers: updatedHelpers,
          helperCount: updatedHelpers.length,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to offer help");
      }

      setShowHelpModal(false);
      setHelpContent("");
      await fetchRequests(1, true);
      toast.success("Help offered successfully");
    } catch (error) {
      console.error("Error offering help:", error);
      toast.error("Unable to offer help right now");
    } finally {
      setHelping(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  const filteredRequests = requests.filter((request) => {
    const term = searchTerm.toLowerCase();
    return (
      request.title.toLowerCase().includes(term) ||
      request.description.toLowerCase().includes(term) ||
      request.tags.some((tag) => tag.toLowerCase().includes(term))
    );
  });

  if (!user) {
    return <AppSpinner label="Loading the explore feed..." />;
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Explore"
            title="Browse active requests and step in where you can help most."
            description="Use filters to surface the right requests, then send meaningful help without leaving the feed."
            actions={
              <Link
                href="/my-requests"
                className="inline-flex items-center justify-center rounded-2xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-medium text-slate-100 hover:border-violet-400/40 hover:bg-slate-800"
              >
                View my requests
              </Link>
            }
          />

          <div className="grid gap-6 lg:grid-cols-[0.36fr_0.64fr]">
            <SurfaceCard className="h-fit p-6 lg:sticky lg:top-24">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-violet-200" />
                <p className="text-sm uppercase tracking-[0.26em] text-slate-400">Filters</p>
              </div>

              <div className="mt-6 space-y-5">
                <SelectField
                  label="Category"
                  value={filters.category}
                  onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
                >
                  <option>All categories</option>
                  {categoryOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </SelectField>
                <SelectField
                  label="Urgency"
                  value={filters.urgency}
                  onChange={(event) => setFilters((current) => ({ ...current, urgency: event.target.value }))}
                >
                  <option>All</option>
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </SelectField>
                <SelectField
                  label="Status"
                  value={filters.status}
                  onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
                >
                  <option>Open</option>
                  <option>In Progress</option>
                  <option>Solved</option>
                  <option>All</option>
                </SelectField>
                <InputField
                  label="Search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search requests, descriptions, or tags"
                />
              </div>
            </SurfaceCard>

            <div className="space-y-4">
              {loading ? (
                <AppSpinner label="Loading requests..." />
              ) : filteredRequests.length === 0 ? (
                <EmptyState
                  title="No requests match these filters"
                  description="Try broadening the search or create a new request to get the feed moving."
                  action={
                    <Link href="/create-request" className="text-sm text-violet-200 hover:text-white">
                      Create a request
                    </Link>
                  }
                />
              ) : (
                filteredRequests.map((request, index) => {
                  const alreadyHelped = request.helpers.some((helper) => helper.userId === user?._id);
                  const isRequester = request.requesterId === user?._id;

                  return (
                    <motion.div
                      key={request._id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <SurfaceCard className="p-6">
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

                        <h3 className="mt-5 text-2xl font-semibold text-slate-50">{request.title}</h3>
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

                        {request.helpers.length > 0 ? (
                          <div className="mt-5 rounded-3xl border border-emerald-400/15 bg-emerald-500/10 p-4">
                            <p className="text-sm font-medium text-emerald-100">
                              {request.helpers.length} helper{request.helpers.length > 1 ? "s have" : " has"} already responded
                            </p>
                          </div>
                        ) : null}

                        <div className="mt-6 flex flex-col gap-4 border-t border-white/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-medium text-slate-100">{request.requesterName}</p>
                            <p className="text-sm text-slate-400">{request.requesterLocation || "Remote"}</p>
                          </div>
                          <div className="flex flex-col gap-3 sm:flex-row">
                            <Link
                              href={`/request/${request._id}`}
                              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm text-slate-100 hover:border-violet-400/40 hover:bg-slate-800"
                            >
                              Open details
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                            {!isRequester && request.status !== "Solved" ? (
                              <PrimaryButton
                                type="button"
                                onClick={() => openHelpModal(request)}
                                disabled={alreadyHelped}
                                className="gap-2"
                              >
                                <Send className="h-4 w-4" />
                                {alreadyHelped ? "Already helped" : "Offer help"}
                              </PrimaryButton>
                            ) : null}
                          </div>
                        </div>
                      </SurfaceCard>
                    </motion.div>
                  );
                })
              )}

              <div ref={loaderRef} className="py-6 text-center">
                {loadingMore ? <p className="text-sm text-slate-400">Loading more requests...</p> : null}
                {!hasMore && requests.length > 0 ? (
                  <p className="text-sm text-slate-500">You have reached the end of the feed.</p>
                ) : null}
              </div>
            </div>
          </div>
        </PageSection>
      </div>

      <Modal
        open={showHelpModal}
        title="Offer help"
        description={selectedRequest ? `Respond to "${selectedRequest.title}" with a helpful next step, resource, or plan.` : undefined}
        onClose={() => {
          setShowHelpModal(false);
          setHelpContent("");
        }}
      >
        <div className="space-y-4">
          <TextareaField
            label="How can you help?"
            rows={6}
            value={helpContent}
            onChange={(event) => setHelpContent(event.target.value)}
            placeholder="Share a useful suggestion, resource, or action plan."
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <PrimaryButton type="button" onClick={handleOfferHelp} disabled={helping} className="flex-1">
              {helping ? "Submitting..." : "Submit help"}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                setShowHelpModal(false);
                setHelpContent("");
              }}
              className="flex-1"
            >
              Cancel
            </SecondaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
