// 앱 전체에서 쓰는 색상, 간격, 모서리, 글자 크기
// 색을 바꾸고 싶으면 여기만 고치면 모든 화면에 적용돼요.

export const colors = {
  // 컨셉: 숲 · 대나무 · 허브 · 치유 (2026-11-23 색상 시안 2차, 메인 #0CE600)
  bg: "#FAFAFA", // 화면 배경 (아주 연한 회색, 12/4: 쨍한 #FFFFFF는 눈이 아파서 바꿈)
  surface: "#EEFCEB", // 연한 카드/입력창 배경 (아침 이슬)
  surfaceStrong: "#DDF5D8", // 조금 더 진한 배경 (플레이스홀더 등)
  border: "#DCEBD8", // 테두리
  text: "#15241A", // 기본 글자 (밤숲)
  textSub: "#4E6155", // 보조 글자
  textMuted: "#93A698", // 흐린 글자 (힌트, 비활성)
  brand: "#0CE600", // 메인 새잎 초록: 로고·선택 테두리·그래프처럼 글자가 안 올라가는 곳에만
  primary: "#4A9459", // 주요 버튼, 선택 상태 (차분한 잎새 초록) - 연초록 배경과 어울리게 채도를 낮춤 (11/23)
  primaryDark: "#2F6B3B", // 누른 상태, 흰 배경 위 초록 글자·링크 (깊은 숲)
  primarySoft: "#DCEFDA", // 선택된 칩·연한 강조 배경 (새싹)
  sun: "#FFC93C", // 포인트 (햇살, '마음온'의 '온')
  secondary: "#2E86C9", // 서브 색 (맑은 호수 파랑): 안내, 지도, 링크
  secondarySoft: "#E4F1FB", // 연한 파랑 배경 (안내 박스 등)
  onPrimary: "#FFFFFF", // 주요 버튼 위 글자
  danger: "#E0473C",
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, full: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const fontSize = { display: 26, title: 22, h2: 17, body: 15, small: 13, tiny: 11 };
