// 앱 전체에서 쓰는 색상, 간격, 모서리, 글자 크기
// 색을 바꾸고 싶으면 여기만 고치면 모든 화면에 적용돼요.

export const colors = {
  // 메인: 숲 초록 / 서브: 호수 파랑 (차분하고 자연에서 치유받는 느낌)
  bg: "#F7F9F6", // 화면 배경 (살짝 초록빛 도는 흰색)
  surface: "#EDF2EC", // 연한 카드/입력창 배경
  surfaceStrong: "#DFE7DF", // 조금 더 진한 배경 (플레이스홀더 등)
  border: "#DCE4DC", // 테두리
  text: "#1F2A24", // 기본 글자 (짙은 숲색)
  textSub: "#5B6B62", // 보조 글자
  textMuted: "#9AA79F", // 흐린 글자 (힌트, 비활성)
  primary: "#4A7C63", // 주요 버튼, 선택 상태 (숲 초록)
  primaryDark: "#355C48", // 누른 상태, 강조 글자
  primarySoft: "#E4EEE7", // 선택된 칩·연한 강조 배경
  secondary: "#4F7A94", // 서브 색 (호수 파랑): 안내, 지도, 링크
  secondarySoft: "#E3ECF2", // 연한 파랑 배경 (안내 박스 등)
  onPrimary: "#FFFFFF", // 주요 버튼 위 글자
  danger: "#C4534A",
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, full: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const fontSize = { display: 26, title: 22, h2: 17, body: 15, small: 13, tiny: 11 };
