import { AskDialog } from "@/components/ask-dialog";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import { Suspense } from "react";
import { AccountProvider } from "@/components/account-provider";
import { ChatWidget } from "@/components/chat-widget";
import { UsageCounter } from "@/components/usage-counter";
import { Ambient } from "@/components/ambient";
import { DemoBanner } from "@/components/demo-banner";
import { FeedbackButton } from "@/components/feedback-button";
import { Footer } from "@/components/footer";
import { LangRoot } from "@/components/lang-root";
import { Nav } from "@/components/nav";
import { PhoneBridge } from "@/components/phone-bridge";
import { Welcome } from "@/components/welcome";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["400", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Hapi – your next step abroad",
  description: "Built by a student, for students. Find opportunities you can really apply to, check universities, plan the real cost and let family sponsor it with PayPal.",
  // What WhatsApp, Instagram and others show for a shared link; the picture is app/opengraph-image.png.
  openGraph: { type: "website", siteName: "Hapi", description: "Scholarships, internships, hackathons, exchanges and universities you can really apply to, with their dates and the real cost. Free for students." },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Hapi", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f7f5f0" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col text-slate-900 print:bg-white">
        <Ambient />
        <AccountProvider>
        <LangRoot>
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>
        <Welcome />
        <Nav />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 print:max-w-none print:p-0">{children}</main>
        <Footer />
        <FeedbackButton />
        <ChatWidget />
        <UsageCounter />
        <PhoneBridge />
        <AskDialog />
        </LangRoot>
        </AccountProvider>
      </body>
    </html>
  );
}
