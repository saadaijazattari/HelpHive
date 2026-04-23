export interface StoredUser {
  _id: string;
  name: string;
  role: string;
  location?: string;
  trustScore?: number;
  contributions?: number;
  skills?: string[];
  interests?: string[];
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
}

export function getStoredUser<T = StoredUser>() {
  const raw = localStorage.getItem("user");
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
