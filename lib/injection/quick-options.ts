import type { ScheduledProtocolEvent } from "@/lib/protocol-calendar/service";

export type QuickInjectionOption = ScheduledProtocolEvent & { kind?: "scheduled" | "as_needed" };
