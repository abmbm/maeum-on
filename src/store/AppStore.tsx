// 앱 전체에서 공유하는 데이터 저장소
// - 닉네임, 감정 일기, 상담 기록: Firebase(Firestore)에 저장 ✅
// - 기관: Firestore places에서 불러오기 ✅
// - 후기, 즐겨찾기: 아직 예시 데이터 (앱을 껐다 켜면 처음으로 돌아가요)
// 화면들은 useAppStore()만 쓰기 때문에, 이 파일 안쪽만 바꾸면 화면은 그대로 진짜 데이터를 보여줘요.

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Alert } from "react-native";
import { MOCK_REVIEWS } from "../data/mock";
import type { CounselingRecord, Diary, Place, Review } from "../data/types";
import { getMyProfile, watchAuth } from "../services/auth";
import * as counselingService from "../services/counseling";
import * as diaryService from "../services/diary";
import * as placesService from "../services/places";
import { toDateKey } from "../utils/date";

type AppStore = {
  nickname: string;
  diaries: Diary[];
  diariesLoading: boolean; // 일기를 처음 불러오는 중인지 (로딩 화면용)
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

// 저장 실패 안내 (화면은 기다리지 않고 바로 넘어가니까, 실패하면 알림으로 알려줘요)
function showSaveError(error: unknown) {
  console.warn("[저장 실패]", error);
  Alert.alert("저장하지 못했어요", "인터넷 연결을 확인하고 다시 시도해 주세요.");
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [diariesLoading, setDiariesLoading] = useState(true);

  const [counselingRecords, setCounseling] = useState<CounselingRecord[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);

  // TODO(백엔드): 후기, 즐겨찾기도 Firebase로 교체 예정
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  // 로그인한 사람이 바뀌는지 지켜봐요 (로그인·로그아웃)
  useEffect(() => watchAuth((user) => setUid(user?.uid ?? null)), []);

  // 기관 목록은 로그인한 사람만 읽을 수 있어서, 로그인한 뒤 한 번 불러와요
  useEffect(() => {
    if (!uid) {
      setPlaces([]);
      return;
    }
    placesService
      .getPlaces()
      .then(setPlaces)
      .catch((e) => console.warn("[기관 목록 불러오기 실패]", e));
  }, [uid]);

  // 로그인하면 내 상담 기록을 불러오고, 로그아웃하면 비워요
  useEffect(() => {
    if (!uid) {
      setCounseling([]);
      return;
    }
    return counselingService.watchMyCounseling(uid, setCounseling, (e) =>
      console.warn("[상담 기록 불러오기 실패]", e),
    );
  }, [uid]);

  // 로그인하면 내 닉네임과 일기를 불러오고, 로그아웃하면 비워요
  useEffect(() => {
    if (!uid) {
      setNickname("");
      setDiaries([]);
      setDiariesLoading(false);
      return;
    }
    setDiariesLoading(true);
    getMyProfile()
      .then((profile) => setNickname(profile?.nickname ?? ""))
      .catch((e) => console.warn("[프로필 불러오기 실패]", e));
    return diaryService.watchMyDiaries(
      uid,
      (list) => {
        setDiaries(list);
        setDiariesLoading(false);
      },
      (e) => {
        console.warn("[일기 불러오기 실패]", e);
        setDiariesLoading(false);
      },
    );
  }, [uid]);

  const store: AppStore = {
    nickname,
    diaries,
    diariesLoading,
    // 같은 날짜에 이미 기록이 있으면 새 기록으로 바뀌어요 (하루에 한 개)
    addDiary: (d) => {
      diaryService.saveDiary(d).catch(showSaveError);
    },
    updateDiary: (d) => {
      diaryService.updateDiary(d).catch(showSaveError);
    },
    deleteDiary: (id) => {
      diaryService.deleteDiary(id).catch(showSaveError);
    },
    counselingRecords,
    // id를 먼저 만들어 돌려주고, 저장은 뒤에서 진행해요
    addCounseling: (r) => {
      const id = counselingService.newCounselingId();
      counselingService.saveCounseling({ ...r, id }).catch(showSaveError);
      return id;
    },
    updateCounseling: (r) => {
      counselingService.saveCounseling(r).catch(showSaveError);
    },
    places,
    getPlace: (id) => places.find((p) => p.id === id),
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
