// 앱 전체에서 쓰는 색상, 간격, 모서리, 글자 크기
// 색을 바꾸고 싶으면 여기만 고치면 모든 화면에 적용돼요.

export const colors = {
  // 12/10 컨셉 변경: 캐릭터 '온이' 팔레트 (구름 몸통·선·볼터치·연필·종이)
  //   전: 숲 · 대나무 · 허브 (초록) → 후: 온이의 따뜻한 흰색 + 진회색 선 + 분홍·노랑 포인트
  bg: "#FAFAFA", // 화면 배경 (12/4에 정한 아주 연한 회색 그대로)
  surface: "#FFF7F3", // 연한 카드/입력창 배경 (온이 구름 몸통)
  surfaceStrong: "#F4EDE3", // 조금 더 진한 배경 (온이가 든 종이)
  border: "#ECE5E0", // 테두리 (따뜻한 연회색)
  text: "#3B3638", // 기본 글자 (온이 선보다 한 단계 진하게 - 잘 읽히도록)
  textSub: "#575254", // 보조 글자 (온이 테두리·눈·입 선 색)
  textMuted: "#A39C9C", // 흐린 글자 (힌트, 비활성)
  brand: "#FCD381", // 포인트 노랑 (온이 연필): 기록하기 + 버튼 등
  primary: "#C8654D", // 주요 버튼, 선택 상태 (12/10: 진회색 → 따뜻한 테라코타, 흰 글자가 잘 보이는 진하기)
  primaryDark: "#A64E39", // 누른 상태, 진한 강조 글자 (테라코타를 한 단계 진하게)
  primarySoft: "#FDE3DC", // 선택된 칩·연한 강조 배경 (온이 볼터치)
  sun: "#FCD381", // 포인트 (햇살 = 온이 연필 노랑)
  secondary: "#F4A99A", // 서브 포인트 (볼터치를 진하게) - 지금은 안 쓰임
  secondarySoft: "#FCE0D6", // 연한 분홍 배경 (온이 연필 지우개) - 지금은 안 쓰임
  onPrimary: "#FFFFFF", // 주요 버튼 위 글자
  onBrand: "#3B3638", // 노랑(brand) 위 글자·아이콘
  danger: "#E0473C",
  // 아래 탭(네비) 색 (12/10): 탁한 회색 대신 온이 볼터치를 진하게 한 따뜻한 살구·테라코타
  tabActive: "#C8654D", // 선택된 탭 아이콘·글자 (밝은 배경에서도 잘 보이게 조금 진하게)
  tabInactive: "#B8ADA8", // 선택 안 된 탭 (따뜻한 베이지 회색)
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, full: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const fontSize = { display: 26, title: 22, h2: 17, body: 15, small: 13, tiny: 11 };
