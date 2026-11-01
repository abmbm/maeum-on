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
  aiSummary?: string; // AI 한 줄 정리 (2단계에서 Gemini로 생성 예정)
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
};

export type Review = {
  id: string;
  placeId: string;
  tags: string[];
  comment: string;
  verified: boolean; // 방문 인증 여부
  date: string;
  mine?: boolean; // 내가 쓴 후기인지 (마이페이지 '내가 쓴 후기'용, 작성자 정보는 화면에 안 보내요)
};
