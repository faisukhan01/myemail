import Link from "next/link";
import { ArrowRight, Users, Megaphone, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Users,
    title: "Leads",
    description:
      "Import hundreds of prospects by pasting a CSV. Search, filter and track every medspa, clinic or shop you're targeting.",
  },
  {
    icon: Megaphone,
    title: "Campaigns",
    description:
      "Build multi-step email sequences with variables like {{first_name}} and {{business_name}} — initial email plus up to three follow-ups.",
  },
  {
    icon: Zap,
    title: "Automation",
    description:
      "An hourly trigger sends due emails through your connected sender (Gmail SMTP or Resend), schedules the next step, and stops the sequence the moment a lead replies.",
  },
];

// Free stock footage (Pexels license) — abstract loop for the hero background.
const VIDEO_URL = "https://videos.pexels.com/video-files/3129671/3129671-uhd_2560_1440_30fps.mp4";

export default function LandingPage() {
  return (
    <div className="min-h-svh bg-background">
      <header className="relative flex min-h-svh flex-col overflow-hidden">
        {/* Background video with graceful gradient fallback */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-background to-background" />
        <video
          className="absolute inset-0 h-full w-full object-cover opacity-40"
          src={VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/85 via-background/55 to-background" />

        <nav className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/15 text-primary">
              <Zap className="h-4 w-4" />
            </span>
            <span className="font-semibold tracking-tight">LeadPilot</span>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/signin">Sign in</Link>
          </Button>
        </nav>

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
          <h1 className="max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
            Cold outreach on autopilot
          </h1>
          <p className="mt-5 max-w-xl text-balance text-base text-muted-foreground sm:text-lg">
            Import your leads once, build a follow-up sequence, and let LeadPilot send the right email at the right time.
          </p>
          <Button size="lg" className="mt-8" asChild>
            <Link href="/signin">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-24">
        <div className="grid gap-5 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border bg-card p-6 shadow-card transition-colors hover:border-primary/30"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/15 text-primary">
                <feature.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-semibold tracking-tight">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t py-8">
        <p className="text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} LeadPilot — cold outreach for solo operators.
        </p>
      </footer>
    </div>
  );
}
