"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type InstallContextValue = {
  installed: boolean;
  requestInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
};

const InstallContext = createContext<InstallContextValue | null>(null);

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function subscribeDisplayMode(callback: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function InstallProvider({ children }: { children: ReactNode }) {
  const inApp = useSyncExternalStore(subscribeDisplayMode, standalone, () => false);
  const [installed, setInstalled] = useState(false);
  const prompt = useRef<InstallPrompt | null>(null);

  useEffect(() => {
    function beforeInstall(event: Event) {
      if (typeof (event as InstallPrompt).prompt !== "function") return;
      event.preventDefault();
      prompt.current = event as InstallPrompt;
    }
    function afterInstall() {
      prompt.current = null;
      setInstalled(true);
    }
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", afterInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", afterInstall);
    };
  }, []);

  async function requestInstall() {
    const event = prompt.current;
    if (!event) return "unavailable" as const;
    // The browser permits each captured prompt to be used once.
    prompt.current = null;
    await event.prompt();
    const choice = await event.userChoice;
    return choice.outcome;
  }

  return <InstallContext.Provider value={{ installed: inApp || installed, requestInstall }}>{children}</InstallContext.Provider>;
}

export function useInstallApp() {
  const context = useContext(InstallContext);
  if (!context) throw new Error("Install controls require InstallProvider.");
  return context;
}
