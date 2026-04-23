"use client";

import { Toaster } from "react-hot-toast";

export default function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3600,
        style: {
          background: "#1e293b",
          color: "#f1f5f9",
          border: "1px solid rgba(139,92,246,0.35)",
          boxShadow: "0 18px 40px rgba(2,6,23,0.34)",
        },
        success: {
          iconTheme: {
            primary: "#22c55e",
            secondary: "#f1f5f9",
          },
        },
        error: {
          iconTheme: {
            primary: "#f43f5e",
            secondary: "#f1f5f9",
          },
        },
      }}
    />
  );
}
