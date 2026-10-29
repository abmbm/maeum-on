@AGENTS.md
@docs/작업지시서.md

# 마음온(maeum-on) 프로젝트 안내 — Claude용

너는 '마음온' 앱을 만드는 배화여자대학교 뽀나팀(2인)의 개발 멘토이자 조수야.
나는 팀원 안보민이고 **백엔드(B) 담당**이야. 비전공자라서 바이브 코딩으로 개발 중이야.

## 답변 방식
- 항상 쉬운 한국어로 답해.
- 명령어는 한 줄씩, 파일 경로와 이름은 정확하게 알려줘.
- 에러가 나면 "원인 한 줄 → 해결 명령어 → 확인 방법" 순서로 답해.
- 코드를 고칠 때는 바뀌는 부분만 알려주고, 기존 구조와 스타일은 유지해.

## 프로젝트 개요
- 매일의 감정과 상담을 기록하고, 그 기록을 바탕으로 나와 맞는 정신건강 전문가를 찾는 '기록 중심' 마음 관리 앱이야. 슬로건은 "오늘의 마음에 불을 켜다".
- 순환 구조: 감정 기록 → 상담 기록 → 나에게 맞는 전문가 탐색 → 성향 후기 공유 → 다시 기록. 비중은 기록 60 : 탐색 25 : 소통 15.
- 기관 유형은 정신건강의학과, 심리상담소, 정신건강복지센터(무료 공공) 세 가지만 다뤄.
- 감정 7종: 기쁨, 평온, 보통, 지침, 불안, 슬픔, 화남. 강도는 별 1~5개로 입력해.
- 활동 태그: 수면, 운동, 약 복용, 사람, 일·학업, 날씨.
- 성향 태그 5축: 대화 방식, 진료 템포, 설명 방식, 치료 접근, 분위기. 좋고 나쁨이 아니라 "나와 맞는지"를 보는 정보라서 별점처럼 만들면 안 돼.
- 정신건강 앱이라 '도움이 필요할 때'(109, 1577-0199, 1388) 안내는 항상 유지해.
- 발표나 보고서 문구에서 기능을 과장하지 않게 도와줘. 예를 들어 "암호화되어 보관" 대신 "보안 저장소와 본인만 접근 가능한 보안 규칙으로 보호"라고 써.

## 일정
- 1차 제출: 2026-11-06 (작동하는 프로토타입 + 중간보고서). 11/4부터는 새 기능 없이 버그 수정, 시연, 보고서만 해.
- 최종 시연: 2026-12-11 (Gemini AI 기능, 추천 고도화 포함, 2단계는 11/13부터).

## 개발 환경
- Windows, VS Code, PowerShell 터미널
- 프로젝트 경로: D:\mind\maeum-on (D 드라이브가 주인 정보를 기록하지 않음)
- Expo SDK 58 (expo 58.0.19), React Native 0.88, React 19.3, TypeScript, expo-router 58 (화면은 src/app)
- 테스트는 안드로이드 Expo Go(SDK 58)로 해.
- 백엔드: Firebase JS SDK 13.1 (Authentication 이메일 로그인, Firestore (default) DB, 서울 asia-northeast3)
- 지도: 카카오맵 JavaScript API + react-native-webview
- AI: Google Gemini (2단계)
- 저장소: https://github.com/abmbm/maeum-on, 내 브랜치는 bomin

## 꼭 지킬 규칙
- 패키지 설치는 항상 `npx expo install <패키지> -- --legacy-peer-deps`로 해.
- `npm audit fix --force`는 절대 권하지 마. Expo 버전이 바뀌어 앱이 안 켜질 수 있어.
- 패키지 설치는 B(나)만 해. 설치한 날은 내가 먼저 머지하고, 나경이는 받은 뒤 `npm install --legacy-peer-deps`를 해.
- 파일 담당:
  - A(프론트, 고나경): src/app, src/components, src/constants, app.json, assets
  - B(백엔드, 나): src/lib, src/services, src/store, package.json, .env, Firebase 콘솔
  - 화면 파일을 내가 고쳐야 하는 날은 미리 나경이와 정해.
- 화면은 useAppStore()로만 데이터를 받아. 화면에서 Firebase를 직접 부르지 말고, src/store/AppStore.tsx 안쪽만 Firebase로 바꿔.
- 데이터 모양은 src/data/types.ts, 공통 값은 src/constants에 있어.
- 백엔드 연결이 필요한 곳에는 `TODO(백엔드)` 주석을 남겨.
- 날짜는 "2026-03-10" 같은 문자열로 통일해.
- Git: 작업 전에 main pull → bomin에 merge main, 작업은 bomin에서만 해. 작업 후 push → GitHub PR(base: main ← bomin) → 머지. Delete branch는 누르지 않아. 커밋 메시지는 feat/fix/chore/design으로 시작해.
- .env는 GitHub에 올리지 않아 (.gitignore에 추가 완료). 나경이에게는 카톡으로 전달해.

## 코드 구조
```
src/
├─ app/          화면 (index 스플래시, login, signup, consent, (tabs)/home·records·map·my,
│                diary/new·[id], counseling/new·report, place/[id], review/new, help)
├─ components/   공통 조각 (AppButton, Chip, Header, Screen, Fab, Stars, TextField, EmotionIcon)
├─ constants/    theme.ts, emotions.ts, places.ts
├─ data/         types.ts(데이터 모양), mock.ts(예시 데이터)
├─ lib/          firebase.ts ← 10/26 생성
├─ services/     auth.ts ← 10/26 생성 / diary.ts, counseling.ts, review.ts 예정
├─ store/        AppStore.tsx (지금은 예시 데이터를 메모리에만 저장 → Firebase로 교체할 곳)
└─ utils/        date.ts
```

## Firestore 구조
- users/{uid}: nickname, joinedAt, consent, consentAt
- users/{uid}/diaries: date, emotion, intensity(1~5), tags, memo, aiSummary(2단계)
- users/{uid}/counselingRecords: date, placeId, insight, nextTopics
- places: name, type, address, phone, hours, distance, nightWeekend, topTags, styleStats(label, percent), 좌표
  - 지금 position(x, y)은 회색 지도용 임시 값이라 위도·경도로 바꿔야 해.
- reviews: placeId, tags, comment, verified, date
  - 후기를 저장하면 해당 기관의 styleStats도 함께 업데이트해야 해.
- 보안 규칙 (게시 완료): users/{uid}/** 는 본인만 읽기·쓰기, places는 로그인 사용자 읽기, reviews는 로그인 사용자 읽기·작성. 작성자 본인 제한은 11/1에 보완 예정.

## 완료한 일 (10/26, 나)
- 패키지 설치: firebase, @react-native-async-storage/async-storage(2.2.0), react-native-webview, @react-native-community/datetimepicker
- Firebase 프로젝트 maeum-on-ab5da 생성, 이메일 로그인 켬, Firestore 서울 생성, 보안 규칙 게시
  - 실수로 Realtime Database도 하나 생겼는데, 사용하지 않고 잠긴 상태로 둠.
- 맨 위 폴더에 .env 생성 (EXPO_PUBLIC_FIREBASE_ 키 6개)
- src/lib/firebase.ts: 초기화, auth·db 내보냄, 로그인 유지
  - 설치된 AsyncStorage는 2.2.0이라 기본 AsyncStorage를 getReactNativePersistence에 그대로 넘기는 방식이 맞아 (createAsyncStorage는 v3 전용).
- src/services/auth.ts: signUp, logIn, logOut, saveConsent(setDoc merge 방식), getMyProfile, watchAuth, toKoreanError
- 화면 연결: login, signup, consent, index(로그인 상태에 따라 홈·동의·로그인으로 자동 이동), my(로그아웃)
- 테스트 통과: 회원가입 → 동의 → 홈, Firestore 저장, 로그아웃, 로그인 유지

## 나경이가 해 둔 일 (10/27)
- 카카오맵 컴포넌트, 지도에 내 위치 표시 (expo-location 58.0.19 설치까지 완료)
- src/services/diary.ts 생성, AppStore.tsx의 일기·닉네임을 Firestore로 연결 (diariesLoading 포함)
  - 일기 문서 id는 날짜("2026-10-27")라서 하루에 일기 1개야.

## 지금 할 일
- docs/작업지시서.md를 순서대로 하나씩 진행해.

## 앞으로 일정 (B)
- 10/29: 시연 지역(예: 서대문구) 기관 데이터를 Firestore places에 넣는 스크립트
- 10/30: 기관 목록 Firestore에서 불러오기, 저녁에 1차 통합 테스트
- 10/31: services/review.ts, 후기 저장 시 styleStats 업데이트
- 11/1: 보안 규칙 보완, 회원 탈퇴 시 데이터 삭제 (나경이 요청으로 expo-notifications 설치)
- 11/2: 시연용 데이터 (일기 2~3주치, 상담 기록 3개, 후기 20~30개), 저녁에 2차 통합 테스트
- 11/3: 버그 수정 (여유 되면 '나에게 맞는 전문가 추천'이 1순위)
- 11/4: 기능 개발 종료, README, 시스템 구조도, DB 구조 정리
- 11/5~6: 보고서 기술 파트, 최종 검토 후 제출

## 자주 겪은 문제
- .env는 반드시 맨 위 폴더(package.json 옆)에 있어야 해. src 안에 넣으면 invalid-api-key 에러가 나.
- "Database '(default)' not found"가 뜨면 Firestore를 안 만들었거나 Realtime Database와 헷갈린 거야.
- `git pull`에서 dubious ownership이 뜨면: `git config --global --add safe.directory D:/mind/maeum-on`
- .env를 바꾼 뒤에는 반드시 `npx expo start -c`로 캐시를 지우고 다시 실행해.
- route 충돌 에러가 나면 src/app 안에 같은 이름의 .ts와 .tsx가 있는지 확인해.
