// 앱 전체에서 공유하는 데이터 저장소 (임시)
// 지금은 앱 메모리에만 저장돼서, 앱을 껐다 켜면 예시 데이터로 돌아가요.
// 백엔드 담당이 Firebase 함수를 만들면 이 파일 안의 함수만 바꿔 끼우면 돼요.

import { createContext, useContext, useState, type ReactNode } from "react";
import {
  MOCK_COUNSELING,
  MOCK_DIARIES,
  MOCK_NICKNAME,
  MOCK_PLACES,
  MOCK_REVIEWS,
} from "../data/mock";
import type { CounselingRecord, Diary, Place, Review } from "../data/types";
import { toDateKey } from "../utils/date";

type AppStore = {
  nickname: string;
  diaries: Diary[];
  addDiary: (d: Omit<Diary, "id">) => void;
  updateDiary: (d: Diary) => void;
  deleteDiary: (id: string) => void;
  counselingRecords: CounselingRecord[];
  addCounseling: (r: Omit<CounselingRecord, "id">) => string;
  updateCounseling: (r: CounselingRecord) => void;
  places: Place[];
  getPlace: (id: string) => Place | undefined;
  reviews: Review[];
  addReview: (r: Omit<Review, "id" | "date">) => void;
  bookmarks: string[];
  toggleBookmark: (placeId: string) => void;
};

const AppStoreContext = createContext<AppStore | null>(null);

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [diaries, setDiaries] = useState<Diary[]>(MOCK_DIARIES);
  const [counselingRecords, setCounseling] = useState<CounselingRecord[]>(MOCK_COUNSELING);
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  const store: AppStore = {
    nickname: MOCK_NICKNAME,
    diaries,
    // 같은 날짜에 이미 기록이 있으면 새 기록으로 바꿔요 (하루에 한 개)
    addDiary: (d) =>
      setDiaries((prev) => [{ ...d, id: newId() }, ...prev.filter((x) => x.date !== d.date)]),
    updateDiary: (d) => setDiaries((prev) => prev.map((x) => (x.id === d.id ? d : x))),
    deleteDiary: (id) => setDiaries((prev) => prev.filter((x) => x.id !== id)),
    counselingRecords,
    addCounseling: (r) => {
      const id = newId();
      setCounseling((prev) => [{ ...r, id }, ...prev]);
      return id;
    },
    updateCounseling: (r) =>
      setCounseling((prev) => prev.map((x) => (x.id === r.id ? r : x))),
    places: MOCK_PLACES,
    getPlace: (id) => MOCK_PLACES.find((p) => p.id === id),
    reviews,
    addReview: (r) =>
      setReviews((prev) => [{ ...r, id: newId(), date: toDateKey(new Date()) }, ...prev]),
    bookmarks,
    toggleBookmark: (placeId) =>
      setBookmarks((prev) =>
        prev.includes(placeId) ? prev.filter((x) => x !== placeId) : [...prev, placeId],
      ),
  };

  return <AppStoreContext.Provider value={store}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStore {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore는 AppStoreProvider 안에서만 쓸 수 있어요.");
  return ctx;
}
