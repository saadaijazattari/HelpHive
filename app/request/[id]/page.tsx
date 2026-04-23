"use client";

import { Bot, CheckCircle2, Sparkles } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  Modal,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
  TextareaField,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import {
  formatDate,
  getCategoryTone,
  getInitials,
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
  aiSummary: string;
  createdAt: string;
}

function generateFallbackSummary(title: string, description: string) {
  return `${title} needs community support. Focus on the main blocker, the current progress described by the requester, and the fastest next action that can move this request forward. ${description.slice(0, 120)}${description.length > 120 ? "..." : ""}`;
}

export default function RequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const requestId = params.id as string;

  const [user, setUser] = useState<any>(null);
  const [request, setRequest] = useState<Request | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasOfferedHelp, setHasOfferedHelp] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [helpContent, setHelpContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState("");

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

  useEffect(() => {
    if (user) {
      fetchRequest();
    }
  }, [requestId, user]);

  useEffect(() => {
    if (request?.aiSummary) {
      setAiSummary(request.aiSummary);
      return;
    }
    if (request && !aiSummary) {
      fetchAISummary(request.title, request.description);
    }
  }, [request]);

  const fetchRequest = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/requests/${requestId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      const fetchedRequest = data?.request ?? null;
      setRequest(fetchedRequest);
      setHasOfferedHelp(
        fetchedRequest?.helpers?.some((helper: Helper) => helper.userId === user?._id) ?? false
      );
    } catch (error) {
      console.error("Error fetching request:", error);
      toast.error("Unable to load request details");
    } finally {
      setLoading(false);
    }
  };

  const fetchAISummary = async (title: string, description: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/ai/summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, description }),
      });
      const data = await response.json();
      setAiSummary(data.success ? data.summary : generateFallbackSummary(title, description));
    } catch (error) {
      console.error("AI summary error:", error);
      setAiSummary(generateFallbackSummary(title, description));
    }
  };

  const generateAISummary = async () => {
    if (!request) return;

    setSummaryLoading(true);
    try {
      await fetchAISummary(request.title, request.description);
      toast.success("AI summary refreshed");
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleOfferHelp = async () => {
    if (!request || hasOfferedHelp || !helpContent.trim()) {
      toast.error("Add your help details before submitting");
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const updatedHelpers = [
        ...request.helpers,
        {
          userId: user._id,
          userName: user.name,
          helpContent,
          offeredAt: new Date(),
        },
      ];

      const response = await fetch(`/api/requests/${requestId}`, {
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
      setHasOfferedHelp(true);
      toast.success("Your help was shared");
      fetchRequest();
    } catch (error) {
      console.error("Error offering help:", error);
      toast.error("Unable to submit help");
    } finally {
      setSubmitting(false);
    }
  };

  const openHelpModal = () => {
    if (hasOfferedHelp) {
      toast.error("You already offered help on this request");
      return;
    }
    if (request?.requesterId === user?._id) {
      toast.error("You cannot help your own request");
      return;
    }
    setShowHelpModal(true);
  };

  const handleMarkAsSolved = async () => {
    if (!request || request.requesterId !== user?._id) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/requests/${requestId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "Solved" }),
      });

      if (!response.ok) {
        throw new Error("Failed to update request");
      }

      toast.success("Request marked as solved");
      fetchRequest();
    } catch (error) {
      console.error("Error marking as solved:", error);
      toast.error("Unable to mark this request as solved");
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (loading || !user || !request) {
    return <AppSpinner label="Loading request details..." />;
  }

  const isRequester = request.requesterId === user._id;

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-6">
          <SurfaceCard className="p-6 sm:p-8">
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

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-50">{request.title}</h1>
            <p className="mt-5 text-base leading-8 text-slate-300">{request.description}</p>

            <div className="mt-6 flex flex-wrap gap-2">
              {request.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/8 bg-slate-900/70 px-3 py-1 text-xs text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </SurfaceCard>

          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <SurfaceCard className="p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-violet-500/15 p-3 text-violet-100">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">AI Summary</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-50">Smart context snapshot</h2>
                  </div>
                </div>
                <SecondaryButton type="button" onClick={generateAISummary} disabled={summaryLoading}>
                  {summaryLoading ? "Generating..." : "Refresh summary"}
                </SecondaryButton>
              </div>
              <p className="mt-5 text-sm leading-7 text-slate-300">
                {aiSummary || "AI summary will appear here once generated."}
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-6">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Requester</p>
              <div className="mt-5 flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-lg font-semibold text-cyan-100">
                  {getInitials(request.requesterName)}
                </div>
                <div>
                  <p className="text-lg font-medium text-slate-50">{request.requesterName}</p>
                  <p className="text-sm text-slate-400">{request.requesterLocation || "Remote"}</p>
                </div>
              </div>
            </SurfaceCard>
          </div>

          <SurfaceCard className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Helpers</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-50">
                  {request.helperCount} people are ready to support
                </h2>
              </div>
              {!isRequester && !hasOfferedHelp && request.status !== "Solved" ? (
                <PrimaryButton type="button" onClick={openHelpModal}>
                  Offer help
                </PrimaryButton>
              ) : null}
            </div>

            <div className="mt-6 space-y-4">
              {request.helpers.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/10 bg-slate-950/50 p-6 text-sm text-slate-400">
                  No helpers yet. Be the first person to respond.
                </div>
              ) : (
                request.helpers.map((helper) => (
                  <div
                    key={`${helper.userId}-${helper.offeredAt}`}
                    className="rounded-3xl border border-white/8 bg-slate-900/70 p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium text-slate-100">{helper.userName}</p>
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                          Offered {formatDate(helper.offeredAt)}
                        </p>
                      </div>
                      <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-100">
                        Active helper
                      </span>
                    </div>
                    {helper.helpContent ? (
                      <p className="mt-4 text-sm leading-7 text-slate-300">{helper.helpContent}</p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </SurfaceCard>

          <div className="flex flex-wrap gap-3">
            {hasOfferedHelp && !isRequester ? (
              <SecondaryButton type="button" disabled>
                Help already submitted
              </SecondaryButton>
            ) : null}
            {isRequester && request.status !== "Solved" ? (
              <PrimaryButton type="button" onClick={handleMarkAsSolved} className="gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Mark as solved
              </PrimaryButton>
            ) : null}
            {request.status === "Solved" ? (
              <SecondaryButton type="button" disabled className="gap-2">
                <Sparkles className="h-4 w-4" />
                This request is solved
              </SecondaryButton>
            ) : null}
          </div>
        </PageSection>
      </div>

      <Modal
        open={showHelpModal}
        title="Offer help"
        description={`Respond to "${request.title}" with a useful suggestion, resource, or next step.`}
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
            placeholder="Share what you can do, how you would approach it, or which resource could help."
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <PrimaryButton type="button" onClick={handleOfferHelp} disabled={submitting} className="flex-1">
              {submitting ? "Submitting..." : "Submit help"}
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
