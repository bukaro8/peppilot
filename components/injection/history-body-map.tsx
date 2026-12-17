"use client";

import { BodyMap, type BodyMapRotation } from "@/components/injection/body-map";

export function HistoryBodyMap({ rotation, navigation = false }: { rotation: BodyMapRotation; navigation?: boolean }) {
  return <BodyMap value={null} onChange={() => undefined} rotation={rotation} navigation={navigation} readOnly />;
}
