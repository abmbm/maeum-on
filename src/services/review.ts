// src/services/review.ts
// 성향 후기: reviews 컬렉션에 저장하고, 같은 순간에 해당 기관(places)의 성향 태그 통계도 함께 바꿔요.
// 성향 태그는 좋고 나쁨이 아니라 "나와 맞는지"를 보는 정보라서, 평균 점수·별점은 만들지 않고
// "이 태그를 고른 후기가 전체의 몇 %인지"만 계산해요.

import { collection, doc, onSnapshot, orderBy, query, runTransaction } from "firebase/firestore";
import type { Place, Review } from "../data/types";
import { auth, db } from "../lib/firebase";

type ReviewData = Omit<Review, "id" | "mine">;

// 기관 문서에 함께 저장하는 통계 (styleStats, topTags는 화면이 쓰는 모양 그대로)
export type PlaceStats = Pick<Place, "styleStats" | "topTags"> & {
  styleCounts: Record<string, number>; // 태그별 고른 후기 수 (비율을 다시 계산하려고 저장)
  reviewCount: number; // 전체 후기 수
};

const STAT_LIMIT = 3; // 기관 상세에 보여줄 태그 수
const TOP_TAG_LIMIT = 2; // 지도 카드에 보여줄 대표 태그 수

const reviewsRef = collection(db, "reviews");

function myUid(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  return user.uid;
}

// 태그별 개수로 비율 다시 계산 (많이 고른 태그 순서)
function toStats(styleCounts: Record<string, number>, reviewCount: number): PlaceStats {
  const sorted = Object.entries(styleCounts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  return {
    styleCounts,
    reviewCount,
    styleStats: sorted
      .slice(0, STAT_LIMIT)
      .map(([label, count]) => ({ label, percent: Math.round((count / reviewCount) * 100) })),
    topTags: sorted.slice(0, TOP_TAG_LIMIT).map(([label]) => label),
  };
}

// 모든 후기 지켜보기 (최신 날짜 먼저). 돌려받은 함수를 부르면 감시 종료
// myUid: 지금 로그인한 사람. 후기마다 내가 쓴 것인지(mine)만 알려줘요
export function watchReviews(
  myUid: string,
  onChange: (list: Review[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const q = query(reviewsRef, orderBy("date", "desc"));
  return onSnapshot(
    q,
    // uid는 화면에 넘기지 않고 mine(true/false)으로만 바꿔서 보내요 (익명 후기)
    (snap) =>
      onChange(
        snap.docs.map((s) => {
          const { uid, ...data } = s.data() as ReviewData & { uid: string };
          return { ...data, id: s.id, mine: uid === myUid };
        }),
      ),
    (error) => onError?.(error),
  );
}

// 후기 저장 + 기관 통계 업데이트를 한 번에 (트랜잭션: 둘 다 되거나, 둘 다 안 되거나)
// 바뀐 통계를 돌려줘서, 앱이 기관 목록을 다시 불러오지 않아도 바로 반영할 수 있어요
export async function addReview(r: ReviewData): Promise<PlaceStats> {
  const uid = myUid();
  const placeRef = doc(db, "places", r.placeId);
  const reviewRef = doc(reviewsRef);

  return runTransaction(db, async (tx) => {
    const placeSnap = await tx.get(placeRef);
    if (!placeSnap.exists()) throw new Error("기관 정보를 찾을 수 없어요.");
    const place = placeSnap.data() as Partial<PlaceStats>;

    const styleCounts = { ...(place.styleCounts ?? {}) };
    for (const tag of r.tags) styleCounts[tag] = (styleCounts[tag] ?? 0) + 1;
    const stats = toStats(styleCounts, (place.reviewCount ?? 0) + 1);

    tx.set(reviewRef, { ...r, uid });
    tx.update(placeRef, stats);
    return stats;
  });
}
