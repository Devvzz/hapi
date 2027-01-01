import { AskDialog } from "@/components/ask-dialog";
import type { Metadata, Viewport } from "next";
import { Overpass, Overpass_Mono } from "next/font/google";
import { Suspense } from "react";
import { AccountProvider } from "@/components/account-provider";
import { ChatWidget } from "@/components/chat-widget";
import { TabTitle } from "@/components/tab-title";
import { UsageCounter } from "@/components/usage-counter";
import { DemoBanner } from "@/components/demo-banner";
import { FeedbackButton } from "@/components/feedback-button";
import { Footer } from "@/components/footer";
import { LangRoot } from "@/components/lang-root";
import { Nav } from "@/components/nav";
import { PhoneBridge } from "@/components/phone-bridge";
import { Welcome } from "@/components/welcome";
import { SITE } from "@/lib/site";
import "./globals.css";

// Overpass is drawn after the lettering on road signs, which suits a page about finding the way.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin", "latin-ext"] });
const overpassMono = Overpass_Mono({ variable: "--font-overpass-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Hapi – scholarships, hackathons and universities for students",
  description: "Find scholarships, hackathons, internships, exchanges and universities you can really apply to, with the deadline and the real cost. Free, built by a student in Shkodër, Albania.",
  // What WhatsApp, Instagram and others show for a shared link; the picture is app/opengraph-image.png.
  openGraph: { type: "website", siteName: "Hapi", description: "Scholarships, internships, hackathons, exchanges, local events and universities you can really apply to, with their dates and the real cost. Free for students." },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Hapi", statusBarStyle: "default" },
};

// Tells search engines what this site is and who made it.
const ABOUT_SITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Hapi",
  url: SITE,
  description: "Scholarships, hackathons, internships, exchanges and universities for students, with their deadlines and the real cost.",
  inLanguage: ["en", "sq"],
  creator: { "@type": "Person", name: "Devis Hila", url: "https://github.com/Devvzz" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${overpass.variable} ${overpassMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col text-slate-900 print:bg-white">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT_SITE) }} />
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
        <TabTitle />
        <PhoneBridge />
        <AskDialog />
        </LangRoot>
        </AccountProvider>
      </body>
    </html>
  );
}
