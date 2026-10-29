// src/services/places.ts
// 기관 목록: Firestore places 컬렉션에서 불러와요.
// 기관 정보는 scripts/seedPlaces.js 로만 넣고, 앱에서는 읽기만 해요 (보안 규칙도 읽기만 허용).

import { collection, getDocs } from "firebase/firestore";
import type { Place } from "../data/types";
import { db } from "../lib/firebase";

// 기관 목록 한 번 불러오기 (자주 바뀌지 않아서 실시간 구독은 안 해요)
export async function getPlaces(): Promise<Place[]> {
  const snap = await getDocs(collection(db, "places"));
  return snap.docs
    .map((s) => ({ ...(s.data() as Omit<Place, "id">), id: s.id }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
