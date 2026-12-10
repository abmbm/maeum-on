// src/services/auth.ts
// 로그인 관련 함수 모음: 화면에서는 이 함수들만 불러서 쓰면 됨

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
// users/{uid} 문서 모양
export type UserProfile = {
  nickname: string;
  joinedAt: string; // "2026-10-26" 형식
  consent: boolean; // 민감정보 동의 여부
  consentAt?: string;
  avatar?: ProfileAvatar; // 12/10: 프로필 이미지 (없으면 기본)
};

// 프로필 이미지 종류: 기본(사람 아이콘) / 온이 캐릭터. 갤러리 사진은 추후
export type ProfileAvatar = "default" | "oni" | "photo"; // photo: 갤러리 사진 (사진은 휴대폰에만 저장)

// 오늘 날짜를 "2026-10-26" 형식 문자열로
function todayString(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// 회원가입: 계정을 만들고 users/{uid} 문서도 함께 만듦
export async function signUp(email: string, password: string, nickname: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const profile: UserProfile = {
    nickname: nickname.trim(),
    joinedAt: todayString(),
    consent: false,
  };
  await setDoc(doc(db, "users", cred.user.uid), profile);
  return cred.user;
}

// 로그인
export async function logIn(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

// 로그아웃
export async function logOut(): Promise<void> {
  await signOut(auth);
}

// 민감정보 동의 저장 (consent 화면에서 "동의" 눌렀을 때)
// 민감정보 동의 저장 (consent 화면에서 "시작하기" 눌렀을 때)
export async function saveConsent(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  // merge: 문서가 없으면 새로 만들고, 있으면 동의 칸만 바꿈
  await setDoc(
    doc(db, "users", user.uid),
    { consent: true, consentAt: todayString() },
    { merge: true },
  );
}

// 닉네임 바꾸기 (마이페이지). 문서가 없어도 저장돼요
export async function updateNickname(nickname: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  await setDoc(doc(db, "users", user.uid), { nickname: nickname.trim() }, { merge: true });
}

// 12/10: 프로필 이미지 바꾸기 (마이페이지 프로필 동그라미를 눌러서)
export async function updateAvatar(avatar: ProfileAvatar): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  await setDoc(doc(db, "users", user.uid), { avatar }, { merge: true });
}

// 내 프로필 불러오기 (닉네임, 동의 여부 확인용)
export async function getMyProfile(): Promise<UserProfile | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const snap = await getDoc(doc(db, "users", user.uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

// 로그인 상태 지켜보기 (스플래시에서 사용). 돌려받은 함수를 부르면 감시 종료
export function watchAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

// Firebase 에러를 사용자에게 보여줄 한국어 문장으로 바꿈
export function toKoreanError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/email-already-in-use":
      return "이미 가입된 이메일이에요.";
    case "auth/invalid-email":
      return "이메일 형식이 올바르지 않아요.";
    case "auth/weak-password":
      return "비밀번호는 6자 이상이어야 해요.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "이메일 또는 비밀번호가 맞지 않아요.";
    case "auth/too-many-requests":
      return "시도가 너무 많아요. 잠시 후 다시 시도해 주세요.";
    case "auth/network-request-failed":
      return "인터넷 연결을 확인해 주세요.";
    default:
      return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
  }
}
