"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { InputField, PrimaryButton, SecondaryButton, SurfaceCard } from "@/components/ui/primitives";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      document.cookie = `auth-token=${data.token}; path=/; max-age=604800`;
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      toast.success("Welcome back to HelpHive");
      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Unable to sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="absolute inset-0 surface-grid opacity-30" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-5xl"
      >
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <SurfaceCard className="hidden p-8 lg:flex lg:flex-col lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-violet-300/70">HelpHive Access</p>
              <h1 className="mt-4 text-5xl font-semibold leading-tight text-gradient">
                Sign in and jump straight back into the hive.
              </h1>
              <p className="mt-6 max-w-lg text-base leading-8 text-slate-300">
                Manage requests, explore the community feed, and use your AI assistance center with one
                clean workspace.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                "Live request feed",
                "Animated dashboards",
                "Toast-based feedback",
                "AI summaries and insights",
              ].map((item) => (
                <div key={item} className="rounded-2xl border border-white/8 bg-slate-900/70 p-4 text-sm text-slate-200">
                  {item}
                </div>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-6 sm:p-8">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Welcome Back</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-50">HelpHive</h2>
              </div>
              <div className="rounded-2xl bg-violet-500/15 p-3 text-violet-100">
                <Sparkles className="h-5 w-5" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <InputField
                label="Email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@helphive.app"
                required
              />
              <InputField
                label="Password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />

              <PrimaryButton type="submit" disabled={loading} className="w-full gap-2">
                {loading ? "Signing in..." : "Continue to dashboard"}
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            </form>

            <div className="mt-6 flex flex-col gap-4 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between">
              <p>
                New here?{" "}
                <Link href="/signup" className="text-violet-200 hover:text-white">
                  Create your account
                </Link>
              </p>
              <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-white">
                <ArrowLeft className="h-4 w-4" />
                Back to home
              </Link>
            </div>

            <div className="mt-8 rounded-3xl border border-white/8 bg-slate-900/75 p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Demo account</p>
              <div className="mt-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-100">Ayesha Khan</p>
                  <p className="text-sm text-slate-400">ayesha@helphub.ai</p>
                </div>
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setEmail("ayesha@helphub.ai");
                    setPassword("123456");
                    toast.success("Demo credentials filled");
                  }}
                >
                  Use demo
                </SecondaryButton>
              </div>
            </div>
          </SurfaceCard>
        </div>
      </motion.div>
    </div>
  );
}
