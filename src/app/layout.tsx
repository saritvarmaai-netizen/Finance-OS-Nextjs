import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Sidebar } from "@/components/layout";

export const metadata: Metadata = {
  title: "FinanceOS - Personal Finance Manager",
  description: "Local-first personal finance management for Indian households. Track banking, investments, and taxes across Personal, HUF, and Firm entities.",
  keywords: ["Finance", "Personal Finance", "Indian Tax", "HUF", "Investments", "Mutual Funds", "Shares"],
  authors: [{ name: "FinanceOS Team" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "FinanceOS",
    description: "Personal finance management for Indian households",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased min-h-screen flex flex-col">
        <div className="flex flex-1">
          <Sidebar netWorth={0} />
          <main className="flex-1 lg:ml-[220px] min-h-screen">
            {children}
          </main>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
