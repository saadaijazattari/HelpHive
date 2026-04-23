"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  InputField,
  PrimaryButton,
  SelectField,
  SurfaceCard,
} from "@/components/ui/primitives";

export default function SignupForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
    location: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Signup failed");
      }

      document.cookie = `auth-token=${data.token}; path=/; max-age=604800`;
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      toast.success("Account created successfully");
      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Unable to create account");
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
        className="relative w-full max-w-6xl"
      >
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <SurfaceCard className="hidden p-8 lg:flex lg:flex-col lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-violet-300/70">Join HelpHive</p>
              <h1 className="mt-4 text-5xl font-semibold leading-tight text-gradient">
                Build trust by asking clearly and helping generously.
              </h1>
              <p className="mt-6 max-w-lg text-base leading-8 text-slate-300">
                Create a profile for collaboration, AI assistance, progress tracking, and community
                visibility in one place.
              </p>
            </div>
            <div className="space-y-4">
              <div className="rounded-3xl border border-violet-400/20 bg-violet-500/10 p-5">
                <div className="flex items-center gap-3 text-violet-100">
                  <Sparkles className="h-5 w-5" />
                  <p className="font-medium">AI-assisted request writing</p>
                </div>
              </div>
              <div className="rounded-3xl border border-cyan-400/20 bg-cyan-500/10 p-5">
                <div className="flex items-center gap-3 text-cyan-100">
                  <ShieldCheck className="h-5 w-5" />
                  <p className="font-medium">Reputation and trust-based discovery</p>
                </div>
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-6 sm:p-8">
            <div className="mb-8">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Create account</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-50">HelpHive</h2>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-5">
              <InputField
                label="Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ayesha Khan"
                required
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <InputField
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@helphive.app"
                  required
                />
                <InputField
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Choose a secure password"
                  required
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField label="Register as" name="role" value={formData.role} onChange={handleChange}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </SelectField>
                <InputField
                  label="Location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Karachi, Pakistan"
                />
              </div>

              <PrimaryButton type="submit" disabled={loading} className="mt-2 w-full gap-2">
                {loading ? "Creating account..." : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            </form>

            <div className="mt-6 flex flex-col gap-4 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Already have an account?{" "}
                <Link href="/login" className="text-violet-200 hover:text-white">
                  Sign in
                </Link>
              </p>
              <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-white">
                <ArrowLeft className="h-4 w-4" />
                Back to home
              </Link>
            </div>
          </SurfaceCard>
        </div>
      </motion.div>
    </div>
  );
}
