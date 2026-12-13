import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Vialy } from "./vialy";
import { vialyContexts, type VialyContext } from "@/lib/mascot/vialy";

export function VialyState({ context = "empty", title, children, href, action, framed = true }: {
  context?: VialyContext; title: string; children?: React.ReactNode; href?: string; action?: string; framed?: boolean;
}) {
  return <div className={`flex items-center gap-3 ${framed ? "rounded-2xl border border-dashed bg-background p-4 sm:p-5" : ""}`}>
    <Vialy pose={vialyContexts[context]} size="small" />
    <div className="min-w-0 flex-1"><p className="font-semibold">{title}</p>{children && <p className="mt-1 text-sm text-muted-foreground">{children}</p>}{href && action && <Button variant="outline" size="sm" className="mt-3 max-w-full" asChild><Link href={href}>{action}</Link></Button>}</div>
  </div>;
}
