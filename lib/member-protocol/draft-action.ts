type RelatedCycle = { id: string; sourceProtocolId: string | null; status: string };

export function getProtocolDraftAction(protocolId: string, cycles: RelatedCycle[]) {
  const related = cycles.filter((cycle) => cycle.sourceProtocolId === protocolId);
  const active = related.find((cycle) => cycle.status === "active" || cycle.status === "paused");
  if (active) return { href: "/cycles/" + active.id, label: "View active cycle", hasCycles: true };
  if (related.length) return { href: "/protocols/" + protocolId, label: "View protocol", hasCycles: true };
  return { href: "/cycles/new?protocolId=" + protocolId, label: "Start cycle", hasCycles: false };
}
