// 앱 전체에서 공유하는 데이터 저장소
// - 닉네임, 감정 일기, 상담 기록: Firebase(Firestore)에 저장 ✅
// - 기관: Firestore places에서 불러오기 ✅
// - 후기: Firestore reviews에 저장, 저장할 때 기관 성향 태그 비율도 함께 업데이트 ✅
// - 즐겨찾기: users/{uid} 문서의 bookmarks에 저장 ✅
// - 상담 준비 리포트 AI(감정 흐름 + 이야기해 볼 것): 서버 함수 generateReport ✅
// - 나에게 맞는 전문가 추천: 선호 스타일은 users/{uid}의 stylePrefs, 매칭률은 기관 후기 통계로 계산 ✅
// 화면들은 useAppStore()만 쓰기 때문에, 이 파일 안쪽만 바꾸면 화면은 그대로 진짜 데이터를 보여줘요.

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "react-native";
import type {
  CounselingRecord,
  Diary,
  Place,
  Recommendation,
  MedicineItem,
  ReportAI,
  Review,
} from "../data/types";
import * as aiService from "../services/ai";
import * as accountService from "../services/account";
import * as appLockService from "../services/appLock";
import {
  getMyProfile,
  toKoreanError,
  updateAvatar,
  updateNickname,
  watchAuth,
  type ProfileAvatar,
} from "../services/auth";
import * as bookmarkService from "../services/bookmarks";
import * as counselingService from "../services/counseling";
import * as diaryService from "../services/diary";
import * as medicineService from "../services/medicine";
import * as photoService from "../services/profilePhoto";
import * as placesService from "../services/places";
import * as recommendService from "../services/recommend";
import * as reminderService from "../services/reminder";
import * as reviewService from "../services/review";
import { daysAgo, toDateKey } from "../utils/date";

type AppStore = {
  nickname: string;
  updateNickname: (name: string) => Promise<void>; // 마이페이지 닉네임 수정. 실패하면 한국어 메시지로 에러를 던져요
  avatar: ProfileAvatar; // 12/10: 프로필 이미지 (기본 / 온이 / 갤러리 사진)
  searchMedicines: (query: string) => Promise<MedicineItem[]>; // 약 이름 검색 (2글자 이상, 실패하면 에러)
  profilePhotoUri: string | null; // 갤러리 사진 주소 (이 휴대폰에 저장된 게 없으면 null → 기본 프로필로 보여요)
  pickProfilePhoto: () => Promise<boolean>; // 갤러리에서 고르고 저장. 골랐으면 true, 취소하면 false
  setAvatar: (a: ProfileAvatar) => void; // 화면에 바로 바꾸고 저장, 실패하면 되돌려요
  account: { email: string; joinedAt: string; consentAt: string }; // 개인정보 화면용
  // 회원 탈퇴: 비밀번호 확인 → 내 기록 삭제(후기는 익명으로 남김) → 계정 삭제. 실패하면 한국어 메시지로 에러를 던져요
  deleteAccount: (password: string) => Promise<void>;
  diaries: Diary[];
  diariesLoading: boolean; // 일기를 처음 불러오는 중인지 (로딩 화면용)
  streakDays: number; // 연속 기록 일수 (마이페이지용)
  addDiary: (d: Omit<Diary, "id">) => void;
  updateDiary: (d: Diary) => void;
  deleteDiary: (id: string) => void;
  counselingRecords: CounselingRecord[];
  addCounseling: (r: Omit<CounselingRecord, "id">) => string;
  updateCounseling: (r: CounselingRecord) => void;
  deleteCounseling: (id: string) => void;
  places: Place[];
  getPlace: (id: string) => Place | undefined;
  reviews: Review[];
  addReview: (r: Omit<Review, "id" | "date">) => void;
  deleteReview: (id: string) => void; // 12/10: 내 후기 삭제 (기관 통계에서도 빼요)
  updateReview: (id: string, tags: string[], comment: string) => void; // 12/10: 내 후기 수정
  bookmarks: string[];
  toggleBookmark: (placeId: string) => void;
  // 상담 준비 리포트 AI (② 감정 흐름 + ③ 이야기해 볼 것)
  reportAI: ReportAI | null;
  reportAIStatus: "idle" | "loading" | "done" | "failed";
  loadReportAI: (force?: boolean) => void; // 리포트 화면을 열 때 부르기. force=true면 새로 만들기
  // 나에게 맞는 전문가 추천
  stylePrefs: string[]; // 내가 고른 선호 스타일 태그 (후기 5축 글자와 같아요)
  saveStylePrefs: (tags: string[]) => void;
  recommendPlaces: () => Recommendation[]; // 매칭률 높은 순 (후기 없는 기관은 0%)
};

const AppStoreContext = createContext<AppStore | null>(null);

// 연속 기록 일수: 오늘(또는 아직 오늘 기록 전이면 어제)부터 거꾸로, 기록이 끊기지 않은 날 수
// 오늘 아직 안 썼다고 바로 0이 되면 아쉬우니까, 어제까지 이어졌으면 그대로 세요
function countStreak(diaries: Diary[]): number {
  const days = new Set(diaries.map((d) => d.date));
  const start = days.has(daysAgo(0)) ? 0 : 1;
  let count = 0;
  while (days.has(daysAgo(start + count))) count++;
  return count;
}

// 저장 실패 안내 (화면은 기다리지 않고 바로 넘어가니까, 실패하면 알림으로 알려줘요)
// 12/10: 후기 수정·삭제 실패 → 이유(오류 코드)를 같이 보여줘요. 예: permission-denied = 보안 규칙이 막음
function showReviewError(title: string, e: unknown) {
  console.warn(`[${title}]`, e);
  const code = (e as { code?: string })?.code;
  Alert.alert(
    title,
    code ? `오류 코드: ${code}` : e instanceof Error ? e.message : "잠시 후 다시 시도해 주세요.",
  );
}

function showSaveError(error: unknown) {
  console.warn("[저장 실패]", error);
  Alert.alert("저장하지 못했어요", "인터넷 연결을 확인하고 다시 시도해 주세요.");
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatarState] = useState<ProfileAvatar>("default");
  const [profilePhotoUri, setProfilePhotoUri] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [joinedAt, setJoinedAt] = useState("");
  const [consentAt, setConsentAt] = useState("");
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [diariesLoading, setDiariesLoading] = useState(true);

  const [counselingRecords, setCounseling] = useState<CounselingRecord[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [stylePrefs, setStylePrefs] = useState<string[]>([]);

  const [reportAI, setReportAI] = useState<ReportAI | null>(null);
  const [reportAIStatus, setReportAIStatus] = useState<AppStore["reportAIStatus"]>("idle");
  const reportLoadingRef = useRef(false); // 같은 요청이 겹쳐서 두 번 나가지 않게

  // 로그인한 사람이 바뀌는지 지켜봐요 (로그인·로그아웃)
  useEffect(
    () =>
      watchAuth((user) => {
        setUid(user?.uid ?? null);
        setEmail(user?.email ?? "");
      }),
    [],
  );

  // 로그인하면 내 즐겨찾기를 한 번 불러오고, 로그아웃하면 비워요 (리포트 AI 결과도 비워요)
  useEffect(() => {
    setReportAI(null);
    setReportAIStatus("idle");
    if (!uid) {
      setBookmarks([]);
      setStylePrefs([]);
      return;
    }
    bookmarkService
      .getMyBookmarks()
      .then(setBookmarks)
      .catch((e) => console.warn("[즐겨찾기 불러오기 실패]", e));
    recommendService
      .getMyStylePrefs()
      .then(setStylePrefs)
      .catch((e) => console.warn("[선호 스타일 불러오기 실패]", e));
  }, [uid]);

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

  // 후기도 로그인한 사람만 읽을 수 있어요. 새 후기가 올라오면 자동으로 다시 불려요
  useEffect(() => {
    if (!uid) {
      setReviews([]);
      return;
    }
    return reviewService.watchReviews(uid, setReviews, (e) =>
      console.warn("[후기 불러오기 실패]", e),
    );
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
    // 이 휴대폰에 저장해 둔 프로필 사진 (사진을 바꾸면 주소 뒤 숫자를 바꿔서 새 사진이 보이게)
    setProfilePhotoUri(uid ? photoService.getProfilePhotoUri(uid) : null);
    if (!uid) {
      setNickname("");
      setAvatarState("default");
      setDiaries([]);
      setDiariesLoading(false);
      return;
    }
    setDiariesLoading(true);
    getMyProfile()
      .then((profile) => {
        setNickname(profile?.nickname ?? "");
        setAvatarState(profile?.avatar ?? "default");
        setJoinedAt(profile?.joinedAt ?? "");
        setConsentAt(profile?.consentAt ?? "");
      })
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

  // 12/10: 바뀐 기관 통계(태그 비율·후기 수)를 기관 목록에 바로 반영 (null이면 그대로)
  const applyPlaceStats = (placeId: string, stats: reviewService.PlaceStats | null) => {
    if (!stats) return;
    setPlaces((prev) =>
      prev.map((p) =>
        p.id === placeId
          ? {
              ...p,
              styleStats: stats.styleStats,
              topTags: stats.topTags,
              styleCounts: stats.styleCounts,
              reviewCount: stats.reviewCount,
            }
          : p,
      ),
    );
  };

  const store: AppStore = {
    nickname,
    updateNickname: async (name) => {
      try {
        await updateNickname(name);
      } catch (e) {
        console.warn("[닉네임 저장 실패]", e);
        throw new Error(toKoreanError(e));
      }
      setNickname(name.trim());
    },
    avatar,
    searchMedicines: (query) => medicineService.searchMedicines(query),
    profilePhotoUri,
    pickProfilePhoto: async () => {
      if (!uid) return false;
      const uri = await photoService.pickProfilePhoto(uid);
      if (!uri) return false;
      setProfilePhotoUri(`${uri}?v=${Date.now()}`);
      store.setAvatar("photo");
      return true;
    },
    setAvatar: (a) => {
      const prev = avatar;
      setAvatarState(a);
      updateAvatar(a).catch((e) => {
        setAvatarState(prev);
        showSaveError(e);
      });
    },
    account: { email, joinedAt, consentAt },
    deleteAccount: async (password) => {
      try {
        const myUid = uid;
        await accountService.deleteMyAccount(password);
        if (myUid) photoService.deleteProfilePhoto(myUid); // 휴대폰에 저장한 프로필 사진도 지워요
      } catch (e) {
        console.warn("[회원 탈퇴 실패]", e);
        throw new Error(toKoreanError(e));
      }
      // 이 휴대폰에 남은 설정도 정리 (실패해도 탈퇴는 이미 끝났으니 넘어가요)
      await reminderService.clearReminder().catch(() => {});
      await appLockService.setAppLockOn(false).catch(() => {});
    },
    diaries,
    diariesLoading,
    streakDays: countStreak(diaries),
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
    deleteCounseling: (id) => {
      counselingService.deleteCounseling(id).catch(showSaveError);
    },
    places,
    getPlace: (id) => places.find((p) => p.id === id),
    reviews,
    // 저장이 끝나면 바뀐 성향 태그 비율을 기관 목록에 바로 반영해요 (기관 목록은 한 번만 불러오니까)
    addReview: (r) => {
      reviewService
        .addReview({ ...r, date: toDateKey(new Date()) })
        .then((stats) =>
          setPlaces((prev) =>
            prev.map((p) =>
              p.id === r.placeId
                ? {
                    ...p,
                    styleStats: stats.styleStats,
                    topTags: stats.topTags,
                    styleCounts: stats.styleCounts, // 추천 매칭률도 바로 바뀌게
                    reviewCount: stats.reviewCount,
                  }
                : p,
            ),
          ),
        )
        .catch(showSaveError);
    },
    // 12/10: 내 후기 수정·삭제. 후기 목록은 실시간 감시라 자동으로 바뀌고, 기관 통계만 바로 반영해요
    deleteReview: (id) => {
      reviewService
        .deleteReview(id)
        .then(({ placeId, stats }) => applyPlaceStats(placeId, stats))
        .catch((e) => showReviewError("후기를 지우지 못했어요", e));
    },
    updateReview: (id, tags, comment) => {
      reviewService
        .updateReview(id, tags, comment)
        .then(({ placeId, stats }) => applyPlaceStats(placeId, stats))
        .catch((e) => showReviewError("후기를 고치지 못했어요", e));
    },
    bookmarks,
    // 화면에 먼저 바로 반영하고 저장해요. 저장에 실패하면 원래대로 되돌려요
    toggleBookmark: (placeId) => {
      const on = !bookmarks.includes(placeId);
      const apply = (add: boolean) =>
        setBookmarks((prev) =>
          add ? [...prev.filter((x) => x !== placeId), placeId] : prev.filter((x) => x !== placeId),
        );
      apply(on);
      bookmarkService.setBookmark(placeId, on).catch((e) => {
        apply(!on);
        showSaveError(e);
      });
    },
    stylePrefs,
    // 화면에 먼저 반영하고 저장해요. 저장에 실패하면 원래대로 되돌려요
    saveStylePrefs: (tags) => {
      const prev = stylePrefs;
      setStylePrefs(tags);
      recommendService.saveMyStylePrefs(tags).catch((e) => {
        setStylePrefs(prev);
        showSaveError(e);
      });
    },
    recommendPlaces: () => recommendService.recommendPlaces(places, stylePrefs),
    reportAI,
    reportAIStatus,
    // 서버가 같은 날·같은 기록이면 저장해 둔 결과를 바로 돌려줘서, 화면을 열 때마다 불러도 괜찮아요
    loadReportAI: (force = false) => {
      if (!uid || reportLoadingRef.current) return;
      reportLoadingRef.current = true;
      setReportAIStatus("loading");
      aiService
        .getReportAI(force)
        .then((r) => {
          setReportAI(r);
          setReportAIStatus("done");
        })
        .catch((e) => {
          console.warn("[리포트 AI 실패]", e);
          setReportAIStatus("failed");
        })
        .finally(() => {
          reportLoadingRef.current = false;
        });
    },
  };

  return <AppStoreContext.Provider value={store}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStore {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore는 AppStoreProvider 안에서만 쓸 수 있어요.");
  return ctx;
}
