// src/services/recommend.ts
// 나에게 맞는 전문가 추천
// - 내가 고른 선호 스타일(후기 5축 태그)은 users/{uid} 문서의 stylePrefs 칸에 저장해요 (본인만 읽고 씀)
// - 매칭률 = 고른 태그마다 (그 기관에서 그 태그를 고른 후기 수 ÷ 전체 후기 수)의 평균 × 100
//   → 다른 이용자 후기로 본 "나와 맞을 가능성"이에요. 별점·평점이 아니에요.

import { doc, getDoc, setDoc } from "firebase/firestore";
import type { Place, Recommendation } from "../data/types";
import { auth, db } from "../lib/firebase";

function myDocRef() {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  return doc(db, "users", user.uid);
}

// 저장해 둔 선호 스타일 불러오기 (아직 없으면 빈 목록)
export async function getMyStylePrefs(): Promise<string[]> {
  const snap = await getDoc(myDocRef());
  const prefs = snap.data()?.stylePrefs;
  return Array.isArray(prefs) ? (prefs as string[]) : [];
}

// 선호 스타일 저장 (목록 전체를 새로 고른 것으로 바꿔요)
export async function saveMyStylePrefs(tags: string[]): Promise<void> {
  await setDoc(myDocRef(), { stylePrefs: tags }, { merge: true });
}

// 매칭률 계산 (높은 순). 후기가 없는 기관은 0%라서 맨 뒤로 가요
export function recommendPlaces(places: Place[], prefs: string[]): Recommendation[] {
  return places
    .map((place) => {
      const total = place.reviewCount ?? 0;
      const counts = place.styleCounts ?? {};
      const matchedTags = prefs.filter((t) => (counts[t] ?? 0) > 0);
      const match =
        total > 0 && prefs.length > 0
          ? Math.round((prefs.reduce((sum, t) => sum + (counts[t] ?? 0) / total, 0) / prefs.length) * 100)
          : 0;
      return { place, match, matchedTags };
    })
    // 매칭률이 같으면 후기가 더 많은(더 믿을 만한) 기관 먼저
    .sort((a, b) => b.match - a.match || (b.place.reviewCount ?? 0) - (a.place.reviewCount ?? 0));
}
