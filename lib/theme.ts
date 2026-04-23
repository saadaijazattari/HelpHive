export const categoryOptions = [
  "Web Development",
  "Design",
  "Career",
  "Mobile Development",
  "Data Science",
  "Other",
] as const;

export const urgencyOptions = ["Low", "Medium", "High"] as const;
export const requestStatusOptions = ["Open", "In Progress", "Solved"] as const;

export function getCategoryTone(category: string) {
  switch (category) {
    case "Web Development":
      return "border-cyan-400/30 bg-cyan-400/10 text-cyan-200";
    case "Design":
      return "border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-200";
    case "Career":
      return "border-amber-400/30 bg-amber-400/10 text-amber-200";
    case "Mobile Development":
      return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
    case "Data Science":
      return "border-sky-400/30 bg-sky-400/10 text-sky-200";
    default:
      return "border-slate-400/30 bg-slate-400/10 text-slate-200";
  }
}

export function getUrgencyTone(urgency: string) {
  switch (urgency) {
    case "High":
      return "border-rose-400/30 bg-rose-400/10 text-rose-200";
    case "Medium":
      return "border-amber-400/30 bg-amber-400/10 text-amber-200";
    default:
      return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
  }
}

export function getStatusTone(status: string) {
  switch (status) {
    case "Solved":
      return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
    case "In Progress":
      return "border-sky-400/30 bg-sky-400/10 text-sky-200";
    default:
      return "border-violet-400/30 bg-violet-400/10 text-violet-200";
  }
}

export function formatDate(value?: string) {
  if (!value) return "Just now";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getInitials(name?: string) {
  if (!name) return "HH";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
