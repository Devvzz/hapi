import type { Metadata } from "next";
import { PrivacyContent } from "@/components/privacy-content";

export const metadata: Metadata = { title: "Privacy and rules – Hapi", description: "What Hapi saves, who receives it, how to delete it, and the rules for reviews and comments.", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return <PrivacyContent />;
}
