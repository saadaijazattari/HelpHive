import type { Metadata } from "next";
import ToastProvider from "@/components/ui/toast-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "HelpHive",
  description: "HelpHive connects people who need help with people ready to contribute.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <ToastProvider />
        {children}
      </body>
    </html>
  );
}
