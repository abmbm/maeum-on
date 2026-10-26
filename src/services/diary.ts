// src/services/diary.ts
// 감정 일기 관련 함수 모음: users/{uid}/diaries/{날짜} 에 저장해요.
// 하루에 일기 1개라서, 문서 이름(id)을 날짜("2026-10-27")로 써요.
// → 같은 날짜에 다시 쓰면 자동으로 새 일기로 바뀌어요.

import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import type { Diary } from "../data/types";
import { auth, db } from "../lib/firebase";

type DiaryData = Omit<Diary, "id">;

// users/{uid}/diaries 위치
function diariesRef(uid: string) {
  return collection(db, "users", uid, "diaries");
}

function myUid(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  return user.uid;
}

// Firestore는 값이 undefined인 칸을 저장하지 못해서 빼 줘요 (예: 아직 없는 aiSummary)
function clean(d: DiaryData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(d).forEach(([key, value]) => {
    if (value !== undefined) out[key] = value;
  });
  return out;
}

// 내 일기 목록 지켜보기 (최신 날짜 먼저). 저장·수정·삭제하면 자동으로 다시 불려요.
// 돌려받은 함수를 부르면 감시 종료
export function watchMyDiaries(
  uid: string,
  onChange: (list: Diary[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const q = query(diariesRef(uid), orderBy("date", "desc"));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((s) => ({ ...(s.data() as DiaryData), id: s.id }))),
    (error) => onError?.(error),
  );
}

// 새 일기 저장 (같은 날짜가 있으면 덮어씀). 저장된 일기 id(=날짜)를 돌려줌
export async function saveDiary(d: DiaryData): Promise<string> {
  const uid = myUid();
  await setDoc(doc(diariesRef(uid), d.date), clean(d));
  return d.date;
}

// 일기 수정. 날짜를 바꿨으면 옛 날짜 문서를 지우고 새 날짜로 옮겨요
export async function updateDiary(d: Diary): Promise<void> {
  const uid = myUid();
  const { id, ...data } = d;
  if (id === d.date) {
    await setDoc(doc(diariesRef(uid), id), clean(data));
    return;
  }
  const batch = writeBatch(db);
  batch.delete(doc(diariesRef(uid), id));
  batch.set(doc(diariesRef(uid), d.date), clean(data));
  await batch.commit();
}

// 일기 삭제
export async function deleteDiary(id: string): Promise<void> {
  await deleteDoc(doc(diariesRef(myUid()), id));
}
