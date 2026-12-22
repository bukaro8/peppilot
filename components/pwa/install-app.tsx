"use client";

import Image from "next/image";
import Link from "next/link";
import { Download, ArrowRight, X } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { useInstallApp } from "./install-provider";

export function InstallApp({ variant = "card" }: { variant?: "landing" | "card" }) {
  const { installed, requestInstall } = useInstallApp();
  const [pending, setPending] = useState(false);
  const [instructions, setInstructions] = useState<"ios" | "browser" | null>(null);
  const [message, setMessage] = useState("");
  const instructionsId = useId();
  if (installed) return null;

  function showInstructions() {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setInstructions(ios ? "ios" : "browser");
  }

  async function install() {
    if (pending) return;
    setPending(true);
    setMessage("");
    setInstructions(null);
    try {
      const outcome = await requestInstall();
      if (outcome === "unavailable") showInstructions();
      else if (outcome === "dismissed") {
        setMessage("You can install PepPilot later using this button or your browser menu.");
      } else {
        setMessage("Finish installation, then open PepPilot from your home screen.");
      }
    } catch {
      showInstructions();
    } finally {
      setPending(false);
    }
  }

  return <section className={variant === "card" ? "pwa-install mb-4 rounded-2xl border border-primary/20 bg-background p-4 shadow-sm" : "pwa-install w-full space-y-3"} aria-label="Install PepPilot">
    <div className={variant === "card" ? "flex flex-wrap items-center gap-3" : ""}>
      {variant === "card" ? <><Image src="/icons/vialy-192.png" alt="" width={48} height={48} className="shrink-0 rounded-xl" /><div className="min-w-0 flex-1"><h2 className="text-sm font-bold">PepPilot on your home screen</h2><p className="mt-1 text-xs text-muted-foreground">Your daily tracking, one tap away.</p></div></> : null}
      <Button type="button" size={variant === "landing" ? "lg" : "default"} className={variant === "landing" ? "w-full sm:w-auto" : "min-h-11 w-full sm:w-auto"} onClick={install} disabled={pending} aria-expanded={instructions !== null} aria-controls={instructions ? instructionsId : undefined}>
        <Download className="size-4" aria-hidden="true" />{pending ? "Opening installer…" : "Install PepPilot"}
      </Button>
    </div>
    {variant === "landing" ? <div className="space-y-2"><Button variant="outline" size="lg" className="w-full sm:w-auto" asChild><Link href="/dashboard">Continue in browser<ArrowRight className="size-4" aria-hidden="true" /></Link></Button><p className="text-sm text-muted-foreground">Secure, password-free sign in.</p></div> : null}
    {instructions ? <div id={instructionsId} className="mt-3 rounded-xl border bg-muted/40 p-3 text-sm leading-6" role="status">
      <div className="flex items-start justify-between gap-2"><p className="font-semibold">{instructions === "ios" ? "Install on iPhone or iPad" : "Install from your browser"}</p><button type="button" aria-label="Close install instructions" className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setInstructions(null)}><X className="size-4" aria-hidden="true" /></button></div>
      {instructions === "ios" ? <ol className="list-decimal space-y-1 pl-5"><li>Open PepPilot in Safari and tap Share in the browser menu.</li><li>Choose <strong>Add to Home Screen</strong>.</li><li>Enable <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li></ol> : <p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. If you opened this page inside another app, open it in Chrome on Android or Safari on iPhone first.</p>}
    </div> : null}
    {message ? <p role="status" className="mt-3 text-sm text-muted-foreground">{message}</p> : null}
  </section>;
}
