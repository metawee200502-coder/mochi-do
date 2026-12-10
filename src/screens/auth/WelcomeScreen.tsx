import type { Metadata } from "next";
import { finishWelcome } from "@/actions/settings";
import { WelcomeSlides } from "@/components/features/auth/WelcomeSlides";

export const metadata: Metadata = { title: "ยินดีต้อนรับ" };

/** First-visit onboarding (design: Onboarding, 3 slides). Shown once, then remembered with a cookie. */
export default function WelcomeScreen() {
  return <WelcomeSlides finish={finishWelcome} />;
}
