"use client";

import { Edit3, MapPin, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";
import {
  AppSpinner,
  InputField,
  MetricCard,
  PageIntro,
  PageSection,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
} from "@/components/ui/primitives";
import { clearSession, getStoredUser, type StoredUser } from "@/lib/client-auth";
import { getInitials } from "@/lib/theme";

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  role: string;
  location: string;
  skills: string[];
  interests: string[];
  trustScore: number;
  contributions: number;
  badges: string[];
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userRequests, setUserRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    location: "",
    skills: "",
    interests: "",
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      fetchProfile(parsedUser._id);
    }
  }, [router]);

  const fetchProfile = async (userId: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setProfile(data?.user ?? null);
      setUserRequests(data?.userRequests ?? []);
      setEditForm({
        name: data?.user?.name ?? "",
        location: data?.user?.location ?? "",
        skills: data?.user?.skills?.join(", ") ?? "",
        interests: data?.user?.interests?.join(", ") ?? "",
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Unable to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editForm.name,
          location: editForm.location,
          skills: editForm.skills.split(",").map((value) => value.trim()).filter(Boolean),
          interests: editForm.interests.split(",").map((value) => value.trim()).filter(Boolean),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      setProfile(data.user);
      const updatedUser = {
        ...user,
        name: data.user.name,
        location: data.user.location,
        skills: data.user.skills,
        interests: data.user.interests,
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setIsEditing(false);
      toast.success("Profile updated");
    } catch (error: any) {
      toast.error(error.message || "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    toast.success("You have been logged out");
    router.push("/");
  };

  if (loading || !user || !profile) return <AppSpinner label="Loading profile..." />;

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={handleLogout} />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PageSection className="space-y-8">
          <PageIntro
            eyebrow="Profile"
            title="Shape how the community sees your HelpHive identity."
            description="Keep your profile updated so your requests, skills, and interests match the kind of help you want to give and receive."
            actions={
              !isEditing ? (
                <SecondaryButton type="button" onClick={() => setIsEditing(true)} className="gap-2">
                  <Edit3 className="h-4 w-4" />
                  Edit profile
                </SecondaryButton>
              ) : undefined
            }
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_0.75fr]">
            <SurfaceCard className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-18 w-18 items-center justify-center rounded-3xl bg-violet-500/15 px-5 py-4 text-2xl font-semibold text-violet-100">
                  {getInitials(profile.name)}
                </div>
                <div>
                  <h2 className="text-2xl font-semibold text-slate-50">{profile.name}</h2>
                  <p className="text-sm text-slate-400">{profile.email}</p>
                  <div className="mt-2 inline-flex items-center gap-2 text-sm text-slate-300">
                    <MapPin className="h-4 w-4 text-cyan-100" />
                    {profile.location || "Location not set"}
                  </div>
                </div>
              </div>

              {!isEditing ? (
                <div className="mt-8 space-y-6">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Skills</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(profile.skills || []).length > 0 ? (
                        profile.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-white/8 bg-slate-900/70 px-3 py-1 text-xs text-slate-300"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400">No skills added yet.</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Interests</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(profile.interests || []).length > 0 ? (
                        profile.interests.map((interest) => (
                          <span
                            key={interest}
                            className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-100"
                          >
                            {interest}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400">No interests added yet.</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Badges</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(profile.badges || []).length > 0 ? (
                        profile.badges.map((badge) => (
                          <span
                            key={badge}
                            className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-100"
                          >
                            {badge}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400">No badges earned yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-8 space-y-5">
                  <InputField label="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  <InputField label="Location" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} />
                  <InputField label="Skills" value={editForm.skills} onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })} placeholder="Figma, React, UI Writing" />
                  <InputField label="Interests" value={editForm.interests} onChange={(e) => setEditForm({ ...editForm, interests: e.target.value })} placeholder="Hackathons, Mentoring, Community building" />
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <PrimaryButton type="button" onClick={handleUpdateProfile} disabled={saving} className="gap-2">
                      <Save className="h-4 w-4" />
                      {saving ? "Saving..." : "Save profile"}
                    </PrimaryButton>
                    <SecondaryButton type="button" onClick={() => setIsEditing(false)}>
                      Cancel
                    </SecondaryButton>
                  </div>
                </div>
              )}
            </SurfaceCard>

            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <MetricCard label="Trust Score" value={`${profile.trustScore || 0}%`} />
                <MetricCard label="Contributions" value={profile.contributions || 0} />
                <MetricCard label="Requests" value={userRequests.length} />
              </div>
              <SurfaceCard className="p-6">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Recent Requests</p>
                <div className="mt-4 space-y-3">
                  {userRequests.length > 0 ? (
                    userRequests.slice(0, 4).map((request) => (
                      <button
                        key={request._id}
                        type="button"
                        onClick={() => router.push(`/request/${request._id}`)}
                        className="w-full rounded-3xl border border-white/8 bg-slate-900/70 p-4 text-left hover:border-violet-400/30"
                      >
                        <p className="font-medium text-slate-100">{request.title}</p>
                        <p className="mt-2 text-sm text-slate-400">{request.status}</p>
                      </button>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">No requests created yet.</p>
                  )}
                </div>
              </SurfaceCard>
            </div>
          </div>
        </PageSection>
      </div>
    </div>
  );
}
