// 앱에서 쓰는 데이터 모양 정의
// 백엔드(Firebase) 연결할 때도 이 모양을 기준으로 저장하면 화면을 고칠 필요가 없어요.

import type { EmotionId } from "../constants/emotions";
import type { PlaceType } from "../constants/places";

export type Diary = {
  id: string;
  date: string; // "2026-03-10"
  emotion: EmotionId;
  intensity: number; // 0~5 (0.5 단위, 예: 3.5)
  tags: string[];
  memo: string;
  medicines?: string[]; // 12/10: '약 복용' 태그를 골랐을 때 먹은 약 이름 (식약처 허가 이름, 기록용)
  aiSummary?: string; // AI 한 줄 정리 (서버 함수가 Gemini로 만들어 자동으로 채워요. 앱은 쓰지 않아요)
  aiSummaryFailed?: boolean; // AI 정리를 만들지 못했으면 true (기록을 수정하면 다시 시도)
  aiNeedsHelp?: boolean; // 메모에 위험 신호 단어가 있으면 true → '도움이 필요할 때' 안내 표시
};

// 약 이름 검색 결과 한 줄 (식약처 의약품 제품 허가정보에서 이름만)
export type MedicineItem = { name: string; company: string; seq: string };

// 상담 준비 리포트 AI 결과 (서버 함수 generateReport가 만들어요)
export type ReportAI = {
  flow: string; // ② 최근 2주 감정 흐름 (2~3문장)
  topics: string[]; // ③ 이번 상담에서 이야기해 볼 것 (최대 3개)
  createdAt: string; // 만든 날짜 "2026-11-28"
  notEnough: boolean; // 최근 14일 기록이 2일보다 적어서 만들지 않았으면 true
};

export type CounselingRecord = {
  id: string;
  date: string;
  placeId: string;
  insight: string; // 상담에서 얻은 인사이트
  nextTopics: string; // 다음 상담에서 말할 것
};

export type Place = {
  id: string;
  name: string;
  type: PlaceType;
  address: string;
  phone: string;
  hours: string;
  distance: string;
  nightWeekend: boolean; // 야간·주말 운영 여부
  topTags: string[]; // 대표 성향 태그
  styleStats: { label: string; percent: number }[];
  lat: number; // 위도 (예: 37.5145)
  lng: number; // 경도 (예: 127.1059)
  styleCounts?: Record<string, number>; // 태그별 고른 후기 수 (추천 매칭률 계산용)
  reviewCount?: number; // 전체 후기 수
};

// 나에게 맞는 전문가 추천 결과 한 줄
export type Recommendation = {
  place: Place;
  match: number; // 매칭률 0~100 (나와 맞을 가능성, 평점 아님)
  matchedTags: string[]; // 내가 고른 태그 중 이 기관 후기에 나온 것
};

export type Review = {
  id: string;
  placeId: string;
  tags: string[];
  comment: string;
  verified: boolean; // 방문 인증 여부
  visits?: number; // 12/10: 후기 쓸 때 그 기관 상담 기록 수 (4 이상이면 '4회 방문 후기' 배지)
  date: string;
  mine?: boolean; // 내가 쓴 후기인지 (마이페이지 '내가 쓴 후기'용, 작성자 정보는 화면에 안 보내요)
};
