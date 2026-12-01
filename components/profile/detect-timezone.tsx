"use client";

import { useEffect } from "react";
import { detectTimezoneAction } from "@/app/account/actions";
import { detectTimezone } from "@/lib/profile/timezone";

export function DetectTimezone() {
  useEffect(() => {
    const zone = detectTimezone();
    if (zone) void detectTimezoneAction(zone).catch(() => {
      // Retry on the next authenticated visit if the connection was interrupted.
    });
  }, []);
  return null;
}
