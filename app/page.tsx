"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Compass,
  LayoutDashboard,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PrimaryButton, SecondaryButton, SurfaceCard } from "@/components/ui/primitives";

const features = [
  {
    title: "Share a real request",
    description: "Post a clear problem, add context, and let the right people discover it quickly.",
    icon: LayoutDashboard,
  },
  {
    title: "Explore active support",
    description: "Browse open requests by category, urgency, and community relevance.",
    icon: Compass,
  },
  {
    title: "Use AI with intention",
    description: "Improve request quality, extract summaries, and surface platform insights without changing your workflow.",
    icon: Bot,
  },
  {
    title: "Grow community trust",
    description: "Track contribution, reputation, and follow-through in a single collaborative space.",
    icon: Users,
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (token && userData) {
      router.push("/dashboard");
      return;
    }

    setLoading(false);
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass-card rounded-3xl px-10 py-12 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-violet-300/25 border-t-violet-400" />
          <p className="mt-4 text-sm text-slate-300">Opening HelpHive...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="relative overflow-hidden">
      <div className="absolute inset-0 surface-grid opacity-25" />

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 ring-1 ring-violet-400/30">
              <span className="text-lg font-semibold text-violet-100">HH</span>
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-50">HelpHive</p>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Built for community support</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link href="/login" className="rounded-2xl px-4 py-3 text-sm text-slate-300 hover:bg-slate-900/75 hover:text-white">
              Sign in
            </Link>
            <Link href="/signup" className="rounded-2xl bg-violet-500 px-5 py-3 text-sm font-medium text-white hover:bg-violet-400">
              Join HelpHive
            </Link>
          </div>
        </header>

        <section className="grid flex-1 items-center gap-8 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-4 py-2 text-sm text-violet-100">
              <Sparkles className="h-4 w-4" />
              AI-assisted help requests with a cleaner community UI
            </div>
            <h1 className="mt-8 text-5xl font-semibold leading-tight text-slate-50 sm:text-6xl">
              Ask for help, offer support, and keep everything moving inside{" "}
              <span className="text-gradient">HelpHive</span>.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              A modern help network for users who need guidance, helpers who want to contribute, and an
              AI layer that keeps requests sharper and easier to act on.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link href="/signup">
                <PrimaryButton className="w-full gap-2 sm:w-auto">
                  Create account
                  <ArrowRight className="h-4 w-4" />
                </PrimaryButton>
              </Link>
              <Link href="/login">
                <SecondaryButton className="w-full sm:w-auto">Open existing workspace</SecondaryButton>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="space-y-4"
          >
            <SurfaceCard className="overflow-hidden p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-violet-300/70">Support Flow</p>
                  <h2 className="mt-3 text-2xl font-semibold text-slate-50">Community-first workflow</h2>
                </div>
                <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-200">
                  <Bot className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-6 grid gap-3">
                {["Write a request", "Get AI suggestions", "Receive helper responses", "Track trust and outcomes"].map((item, index) => (
                  <div key={item} className="rounded-2xl border border-white/8 bg-slate-900/70 p-4 text-sm text-slate-200">
                    <span className="mr-3 rounded-full bg-violet-500/15 px-2 py-1 text-xs text-violet-100">
                      0{index + 1}
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </motion.div>
        </section>

        <section className="grid gap-4 pb-6 md:grid-cols-2 xl:grid-cols-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * (index + 1) }}
              >
                <SurfaceCard className="h-full p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/12 text-violet-100 ring-1 ring-violet-400/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-slate-50">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-300">{feature.description}</p>
                </SurfaceCard>
              </motion.div>
            );
          })}
        </section>
      </div>
    </main>
  );
}
