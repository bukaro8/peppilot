import { ArrowRight, Compass, Menu } from "lucide-react";
import Link from "next/link";

import { Vialy } from "@/components/mascot/vialy";
import { vialyContexts } from "@/lib/mascot/vialy";
import { Button } from "@/components/ui/button";
import { AppBrand } from "@/components/brand/app-brand";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const navigation = [
  { label: "Home", href: "#main-content" },
  { label: "Catalogue", href: "/catalogue" },
  { label: "Templates", href: "/templates" },
  { label: "Protocols", href: "/protocols" },
  { label: "Cycles", href: "/cycles" },
  { label: "Calendar", href: "/calendar/week" },
  { label: "Community", href: "#community" },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[38rem] bg-[radial-gradient(circle_at_75%_5%,oklch(0.91_0.07_83/.65),transparent_34%),radial-gradient(circle_at_5%_30%,oklch(0.86_0.08_292/.72),transparent_38%)]" />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <AppBrand compact href="#main-content" />

        <nav className="hidden items-center gap-1 sm:flex" aria-label="Primary navigation">
          {navigation.map((item) => (
            <Button key={item.label} variant="ghost" size="sm" asChild>
              <Link href={item.href}>
                {item.label}
              </Link>
            </Button>
          ))}
          <ThemeToggle />
          <Button variant="outline" size="sm" asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </nav>

        <Button variant="outline" size="icon" className="sm:hidden" aria-label="Open navigation" disabled>
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </header>

      <section
        id="main-content"
        className="mx-auto grid w-full max-w-6xl gap-5 px-5 pb-10 pt-4 sm:px-8 sm:pb-16 sm:pt-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-10 lg:pt-16"
      >
        <div className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/65 px-3.5 py-2 text-sm font-semibold text-primary shadow-sm backdrop-blur">
            <Compass className="size-4" aria-hidden="true" />
            Your journey, clearly mapped
          </div>
          <h1 className="text-balance text-4xl font-bold leading-[0.98] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Stay on course with <span className="text-primary">PepPilot.</span>
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-xl">
            A calm, organised home for your peptide journey—designed to make tracking feel simple and progress easier to understand.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/sign-in">
                Get started
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <p className="self-center text-sm text-muted-foreground sm:ml-2">
              Secure, password-free sign in.
            </p>
          </div>
        </div>

        <div className="mx-auto flex items-center justify-center lg:justify-end">
          <Vialy pose={vialyContexts.welcome} size="hero" priority description="Meet Vialy, your friendly PepPilot companion, waving hello" />
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 border-t px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <p>© {new Date().getFullYear()} PepPilot</p>
        <p>Built with clarity and care.</p>
      </footer>
    </main>
  );
}
