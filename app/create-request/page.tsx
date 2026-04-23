"use client";

import { motion } from "framer-motion";
import { Bot, WandSparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  Modal,
  PageIntro,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  SurfaceCard,
  InputField,
  TextareaField,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import { categoryOptions, urgencyOptions } from "@/lib/theme";

export default function CreateRequestPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiSuggestions, setShowAiSuggestions] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState({
    suggestedCategory: "",
    detectedUrgency: "",
    suggestedTags: [] as string[],
    rewriteSuggestion: "",
  });
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    tags: "",
    category: "Web Development",
    urgency: "Medium",
  });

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

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const fallbackAISuggestions = () => {
    const title = formData.title.toLowerCase();
    const description = formData.description.toLowerCase();

    let suggestedCategory = "Other";
    if (
      title.includes("web") ||
      title.includes("html") ||
      title.includes("css") ||
      title.includes("react") ||
      description.includes("website")
    ) {
      suggestedCategory = "Web Development";
    } else if (
      title.includes("design") ||
      title.includes("figma") ||
      title.includes("ui") ||
      title.includes("ux") ||
      description.includes("poster")
    ) {
      suggestedCategory = "Design";
    } else if (
      title.includes("interview") ||
      title.includes("career") ||
      title.includes("job") ||
      description.includes("internship")
    ) {
      suggestedCategory = "Career";
    } else if (
      title.includes("mobile") ||
      title.includes("app") ||
      description.includes("android") ||
      description.includes("ios")
    ) {
      suggestedCategory = "Mobile Development";
    } else if (
      title.includes("data") ||
      title.includes("analysis") ||
      description.includes("python")
    ) {
      suggestedCategory = "Data Science";
    }

    let detectedUrgency = "Medium";
    if (
      description.includes("tomorrow") ||
      description.includes("asap") ||
      description.includes("urgent") ||
      description.includes("deadline") ||
      description.includes("today")
    ) {
      detectedUrgency = "High";
    } else if (
      description.includes("next week") ||
      description.includes("not urgent") ||
      description.includes("whenever")
    ) {
      detectedUrgency = "Low";
    }

    const suggestedTags: string[] = [];
    if (title.includes("javascript") || description.includes("js")) suggestedTags.push("JavaScript");
    if (title.includes("react")) suggestedTags.push("React");
    if (title.includes("html") || description.includes("html")) suggestedTags.push("HTML/CSS");
    if (title.includes("figma") || description.includes("design")) suggestedTags.push("Figma");
    if (title.includes("interview")) suggestedTags.push("Interview Prep");
    if (title.includes("portfolio")) suggestedTags.push("Portfolio");
    if (description.includes("responsive")) suggestedTags.push("Responsive");
    if (description.includes("debug")) suggestedTags.push("Debugging");

    let rewriteSuggestion = "";
    if (formData.description.length < 50) {
      rewriteSuggestion =
        "Add more details about your current progress, what you've tried, and the exact part where you need help.";
    } else if (!formData.description.toLowerCase().includes("deadline")) {
      rewriteSuggestion = "Consider mentioning your deadline so helpers can judge urgency faster.";
    } else {
      rewriteSuggestion = "Your request already has strong context. Mention the ideal type of help for even better matches.";
    }

    setAiSuggestions({
      suggestedCategory,
      detectedUrgency,
      suggestedTags,
      rewriteSuggestion,
    });
    setShowAiSuggestions(true);
    toast.success("AI suggestions are ready");
  };

  const fetchAISuggestions = async () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      toast.error("Add a title and description first");
      return;
    }

    setAiLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/ai/suggestions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          action: "all",
        }),
      });

      const data = await response.json();
      if (data.success) {
        setAiSuggestions({
          suggestedCategory: data.category || "",
          detectedUrgency: data.urgency || "",
          suggestedTags: data.tags || [],
          rewriteSuggestion: data.rewrite || "",
        });
        setShowAiSuggestions(true);
        toast.success("AI suggestions generated");
      } else {
        fallbackAISuggestions();
      }
    } catch (error) {
      console.error("AI fetch error:", error);
      fallbackAISuggestions();
    } finally {
      setAiLoading(false);
    }
  };

  const applyAiSuggestions = () => {
    setFormData((current) => ({
      ...current,
      category: aiSuggestions.suggestedCategory || current.category,
      urgency: aiSuggestions.detectedUrgency || current.urgency,
      tags: [...new Set([...current.tags.split(",").map((tag) => tag.trim()).filter(Boolean), ...aiSuggestions.suggestedTags])].join(", "),
      description: aiSuggestions.rewriteSuggestion || current.description,
    }));
    setShowAiSuggestions(false);
    toast.success("AI suggestions applied to your form");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          tags: formData.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create request");
      }

      toast.success("Request published successfully");
      router.push("/explore");
    } catch (error: any) {
      toast.error(error.message || "Unable to publish request");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (!user) {
    return <AppSpinner label="Opening request composer..." />;
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Create Request"
            title="Turn a rough problem into a request people can actually help with."
            description="Use HelpHive AI to improve clarity, urgency, and tags before you publish."
            actions={
              <SecondaryButton onClick={fetchAISuggestions} disabled={aiLoading} className="gap-2">
                <Bot className="h-4 w-4" />
                {aiLoading ? "Generating..." : "Get AI suggestions"}
              </SecondaryButton>
            }
          />

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <SurfaceCard className="p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                <InputField
                  label="Title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Need review on my JavaScript quiz app before submission"
                  required
                />
                <TextareaField
                  label="Description"
                  name="description"
                  rows={8}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Explain the challenge, what you've already tried, your deadline, and the type of help you need."
                  required
                />
                <InputField
                  label="Tags"
                  name="tags"
                  value={formData.tags}
                  onChange={handleChange}
                  placeholder="JavaScript, Debugging, Review"
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <SelectField label="Category" name="category" value={formData.category} onChange={handleChange}>
                    {categoryOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </SelectField>
                  <SelectField label="Urgency" name="urgency" value={formData.urgency} onChange={handleChange}>
                    {urgencyOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </SelectField>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <PrimaryButton type="submit" disabled={loading} className="gap-2">
                    <WandSparkles className="h-4 w-4" />
                    {loading ? "Publishing..." : "Publish request"}
                  </PrimaryButton>
                  <SecondaryButton type="button" onClick={fetchAISuggestions} disabled={aiLoading}>
                    {aiLoading ? "AI is thinking..." : "Refresh AI help"}
                  </SecondaryButton>
                </div>
              </form>
            </SurfaceCard>

            <SurfaceCard className="p-6">
              <div className="flex items-center gap-3 text-violet-100">
                <div className="rounded-2xl bg-violet-500/15 p-3">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">AI Assistant</p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-50">Request quality panel</h2>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="rounded-3xl border border-white/8 bg-slate-900/70 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Suggested category</p>
                  <p className="mt-3 text-lg font-medium text-slate-100">
                    {aiSuggestions.suggestedCategory || "Waiting for analysis"}
                  </p>
                </div>
                <div className="rounded-3xl border border-white/8 bg-slate-900/70 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Detected urgency</p>
                  <p className="mt-3 text-lg font-medium text-slate-100">
                    {aiSuggestions.detectedUrgency || "Waiting for analysis"}
                  </p>
                </div>
                <div className="rounded-3xl border border-white/8 bg-slate-900/70 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Suggested tags</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {aiSuggestions.suggestedTags.length > 0 ? (
                      aiSuggestions.suggestedTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs text-violet-100"
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-slate-400">No tags yet. Add more context for smarter suggestions.</p>
                    )}
                  </div>
                </div>
                <div className="rounded-3xl border border-white/8 bg-slate-900/70 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Rewrite suggestion</p>
                  <p className="mt-3 text-sm leading-7 text-slate-300">
                    {aiSuggestions.rewriteSuggestion || "Use AI suggestions to improve clarity before publishing."}
                  </p>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </PageSection>
      </div>

      <Modal
        open={showAiSuggestions}
        title="AI Suggestions Ready"
        description="Review the generated category, urgency, tags, and rewritten description before applying them."
        onClose={() => setShowAiSuggestions(false)}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/8 bg-slate-900/70 p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Suggested category</p>
            <p className="mt-2 text-slate-100">{aiSuggestions.suggestedCategory || "No category suggested"}</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-slate-900/70 p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Detected urgency</p>
            <p className="mt-2 text-slate-100">{aiSuggestions.detectedUrgency || "No urgency suggested"}</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-slate-900/70 p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Rewrite suggestion</p>
            <p className="mt-2 text-sm leading-7 text-slate-300">{aiSuggestions.rewriteSuggestion || "No rewrite suggestion"}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <PrimaryButton type="button" onClick={applyAiSuggestions} className="flex-1">
              Apply suggestions
            </PrimaryButton>
            <SecondaryButton type="button" onClick={() => setShowAiSuggestions(false)} className="flex-1">
              Keep editing manually
            </SecondaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
