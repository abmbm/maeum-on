// 앱 전체에서 쓰는 색상, 간격, 모서리, 글자 크기
// 색을 바꾸고 싶으면 여기만 고치면 모든 화면에 적용돼요.

export const colors = {
  bg: "#FFFFFF", // 화면 배경
  surface: "#F5F5F6", // 연한 회색 카드/입력창 배경
  surfaceStrong: "#E9E9EC", // 조금 더 진한 회색 (플레이스홀더 등)
  border: "#E4E4E7", // 테두리
  text: "#18181B", // 기본 글자
  textSub: "#62626B", // 보조 글자
  textMuted: "#A1A1AA", // 흐린 글자 (힌트, 비활성)
  primary: "#18181B", // 주요 버튼, 선택 상태
  onPrimary: "#FFFFFF", // 주요 버튼 위 글자
  danger: "#D14343",
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, full: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const fontSize = { display: 26, title: 22, h2: 17, body: 15, small: 13, tiny: 11 };
