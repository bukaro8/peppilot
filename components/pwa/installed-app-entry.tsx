"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useInstallApp } from "./install-provider";

export function InstalledAppEntry({ children }: { children: ReactNode }) {
  const { installed } = useInstallApp();
  const router = useRouter();
  useEffect(() => {
    if (installed) router.replace("/dashboard");
  }, [installed, router]);

  if (installed) return <main className="flex min-h-screen items-center justify-center p-6"><Link href="/dashboard" className="text-sm font-semibold text-primary">Open PepPilot dashboard</Link></main>;
  return <div data-browser-home>{children}</div>;
}
