// 시연·개발용 예시 데이터 (가짜 데이터)
// 백엔드가 연결되면 이 파일 대신 Firebase에서 불러온 데이터를 쓰면 돼요.
// 날짜는 "오늘 기준 며칠 전"으로 만들어서, 언제 실행해도 캘린더에 기록이 보여요.

import { daysAgo } from "../utils/date";
import type { CounselingRecord, Diary, Place, Review } from "./types";

export const MOCK_NICKNAME = "지수";

export const MOCK_DIARIES: Diary[] = [
  {
    id: "d1",
    date: daysAgo(1),
    emotion: "joy",
    intensity: 3,
    tags: ["수면", "약 복용", "날씨"],
    memo: "오전에는 프로젝트 발표 준비 때문에 조금 불안하고 초조했다. 하지만 팀원들의 응원 덕분에 무사히 마칠 수 있었다. 끝나고 나니 정말 홀가분하다. 오늘 날씨가 참 맑아서 산책하기도 좋았다.",
    aiSummary: "발표 준비로 긴장했지만 끝내고 안도감을 느꼈어요. 수면 패턴과 약 복용이 규칙적이라 전반적으로 안정적인 하루였네요.",
  },
  {
    id: "d2",
    date: daysAgo(2),
    emotion: "anxious",
    intensity: 4,
    tags: ["일·학업"],
    memo: "내일 발표가 걱정돼서 하루 종일 마음이 붕 떠 있었다.",
    aiSummary: "다가오는 발표 때문에 불안이 높았던 하루였어요.",
  },
  {
    id: "d3",
    date: daysAgo(4),
    emotion: "calm",
    intensity: 2,
    tags: ["운동", "수면"],
    memo: "아침에 가볍게 걷고 나니 하루가 차분했다.",
    aiSummary: "운동 후 차분한 하루를 보냈어요.",
  },
  {
    id: "d4",
    date: daysAgo(5),
    emotion: "tired",
    intensity: 3,
    tags: ["일·학업"],
    memo: "과제가 몰려서 너무 지쳤다.",
    aiSummary: "할 일이 많아 지친 하루였어요.",
  },
  {
    id: "d5",
    date: daysAgo(7),
    emotion: "anxious",
    intensity: 5,
    tags: ["일·학업", "사람"],
    memo: "업무량이 많아지니 불안이 확 올라왔다.",
    aiSummary: "업무량이 늘면서 불안이 크게 올라왔어요.",
  },
  {
    id: "d6",
    date: daysAgo(9),
    emotion: "calm",
    intensity: 3,
    tags: ["약 복용", "수면"],
    memo: "약 먹고 푹 잤더니 괜찮았다.",
    aiSummary: "충분히 자고 나서 평온한 하루였어요.",
  },
  {
    id: "d7",
    date: daysAgo(11),
    emotion: "sad",
    intensity: 3,
    tags: ["사람"],
    memo: "친구와 대화하다가 괜히 서운했다.",
    aiSummary: "대인관계에서 서운함을 느낀 하루였어요.",
  },
  {
    id: "d8",
    date: daysAgo(13),
    emotion: "neutral",
    intensity: 2,
    tags: ["날씨"],
    memo: "특별한 일 없이 무난한 하루.",
    aiSummary: "무난하게 흘러간 하루였어요.",
  },
  {
    id: "d9",
    date: daysAgo(16),
    emotion: "calm",
    intensity: 3,
    tags: ["운동"],
    memo: "요가 수업이 좋았다.",
    aiSummary: "요가 덕분에 마음이 편안했어요.",
  },
  {
    id: "d10",
    date: daysAgo(20),
    emotion: "joy",
    intensity: 4,
    tags: ["사람"],
    memo: "오랜만에 가족과 저녁을 먹었다.",
    aiSummary: "가족과 함께해서 즐거운 하루였어요.",
  },
];

export const MOCK_PLACES: Place[] = [
  {
    id: "p1",
    name: "연세 마음 건강 정신과",
    type: "정신건강의학과",
    address: "서울특별시 서대문구 연세로 123 4층",
    phone: "02-000-0001",
    hours: "평일 09:00 ~ 18:00",
    distance: "800m",
    nightWeekend: false,
    topTags: ["공감·경청형", "따뜻함"],
    styleStats: [
      { label: "공감·경청형", percent: 78 },
      { label: "충분히 들어줌", percent: 65 },
      { label: "자세히 설명", percent: 82 },
    ],
    lat: 37.5181,
    lng: 127.1049,
  },
  {
    id: "p2",
    name: "온 마음 심리상담소",
    type: "심리상담소",
    address: "서울특별시 서대문구 신촌로 45 2층",
    phone: "02-000-0002",
    hours: "평일 10:00 ~ 21:00 · 토 10:00 ~ 15:00",
    distance: "1.2km",
    nightWeekend: true,
    topTags: ["질문 유도형", "차분·담백"],
    styleStats: [
      { label: "질문 유도형", percent: 70 },
      { label: "충분히 들어줌", percent: 88 },
      { label: "차분·담백", percent: 61 },
    ],
    lat: 37.5135,
    lng: 127.1003,
  },
  {
    id: "p3",
    name: "서대문구 정신건강복지센터",
    type: "정신건강복지센터",
    address: "서울특별시 서대문구 연희로 248",
    phone: "02-000-0003",
    hours: "평일 09:00 ~ 18:00 (무료 상담)",
    distance: "1.5km",
    nightWeekend: false,
    topTags: ["상담 병행", "편안하고 유쾌"],
    styleStats: [
      { label: "상담 병행", percent: 74 },
      { label: "편안하고 유쾌", percent: 58 },
      { label: "자세히 설명", percent: 69 },
    ],
    lat: 37.5125,
    lng: 127.1095,
  },
  {
    id: "p4",
    name: "새벽빛 정신건강의학과의원",
    type: "정신건강의학과",
    address: "서울특별시 마포구 독막로 77 3층",
    phone: "02-000-0004",
    hours: "평일 10:00 ~ 22:00 · 주말 10:00 ~ 17:00",
    distance: "2.1km",
    nightWeekend: true,
    topTags: ["해결책 제시형", "핵심 위주 효율적"],
    styleStats: [
      { label: "해결책 제시형", percent: 81 },
      { label: "핵심 위주 효율적", percent: 76 },
      { label: "간결하게 전달", percent: 63 },
    ],
    lat: 37.5195,
    lng: 127.1109,
  },
];

export const MOCK_COUNSELING: CounselingRecord[] = [
  {
    id: "c1",
    date: daysAgo(6),
    placeId: "p1",
    insight: "약 용량을 조절해보기로 함. 불안감이 올라올 때 호흡을 먼저 해보라고 하셨다.",
    nextTopics: "약 조절 후 수면 변화 이야기하기",
  },
  {
    id: "c2",
    date: daysAgo(20),
    placeId: "p2",
    insight: "과거 트라우마에 대해 조금 더 깊게 이야기했다. 생각보다 마음이 가벼워졌다.",
    nextTopics: "가족 관계에 대해 이어서 이야기하기",
  },
  {
    id: "c3",
    date: daysAgo(34),
    placeId: "p1",
    insight: "첫 방문. 선생님이 차분하게 이야기를 들어주셔서 편했다.",
    nextTopics: "업무 스트레스 이야기하기",
  },
];

export const MOCK_REVIEWS: Review[] = [
  {
    id: "r1",
    placeId: "p1",
    tags: ["공감·경청형", "따뜻함"],
    comment: "선생님이 정말 따뜻하게 맞아주셔서 첫 방문인데도 편안하게 상담받았어요.",
    verified: true,
    date: daysAgo(3),
  },
  {
    id: "r2",
    placeId: "p1",
    tags: ["자세히 설명", "충분히 들어줌"],
    comment: "약에 대해 하나하나 자세히 설명해 주셔서 안심됐어요.",
    verified: true,
    date: daysAgo(10),
  },
  {
    id: "r3",
    placeId: "p1",
    tags: ["공감·경청형"],
    comment: "말을 끊지 않고 끝까지 들어주셨어요.",
    verified: false,
    date: daysAgo(15),
  },
  {
    id: "r4",
    placeId: "p2",
    tags: ["질문 유도형", "차분·담백"],
    comment: "질문을 통해 스스로 생각을 정리하게 도와주셨어요.",
    verified: true,
    date: daysAgo(5),
  },
  {
    id: "r5",
    placeId: "p3",
    tags: ["편안하고 유쾌"],
    comment: "무료라 부담 없이 시작하기 좋았어요.",
    verified: true,
    date: daysAgo(8),
  },
  {
    id: "r6",
    placeId: "p4",
    tags: ["해결책 제시형"],
    comment: "바로 실천할 수 있는 방법을 알려주셔서 좋았어요.",
    verified: true,
    date: daysAgo(12),
  },
];

// 상담 준비 리포트의 "이번 상담에서 이야기해 볼 것" (2단계에서 AI가 생성할 예정)
export const MOCK_REPORT_SUGGESTIONS = [
  "업무량이 많아질 때 불안도가 급격히 상승하는 패턴이 보여요.",
  "약 복용 후 수면 질은 좋아졌지만 오전 무력감이 남아있어요.",
  "대인관계 태그가 적힌 날 슬픔 감정이 자주 동반되고 있어요.",
];
