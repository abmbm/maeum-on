// 기관 유형과 전문가 성향 태그 정의

export type PlaceType = "정신건강의학과" | "심리상담소" | "정신건강복지센터";

export const PLACE_TYPES: PlaceType[] = ["정신건강의학과", "심리상담소", "정신건강복지센터"];

export type StyleAxis = {
  id: string;
  question: string;
  options: string[];
};

// 성향 태그는 좋고 나쁨이 아니라 "나와 맞는지"를 보는 정보예요.
export const STYLE_AXES: StyleAxis[] = [
  { id: "talk", question: "대화 방식은 어떠셨나요?", options: ["공감·경청형", "해결책 제시형", "질문 유도형"] },
  { id: "tempo", question: "진료 템포는 어떠셨나요?", options: ["충분히 들어줌", "핵심 위주 효율적"] },
  { id: "explain", question: "설명 방식은 어떠셨나요?", options: ["자세히 설명", "간결하게 전달"] },
  { id: "approach", question: "치료 접근 방식은 어떠셨나요?", options: ["약물 중심", "상담 병행", "약물에 신중"] },
  { id: "mood", question: "상담 분위기는 어떠셨나요?", options: ["따뜻함", "차분·담백", "편안하고 유쾌"] },
];
