// src/services/counseling.ts
// 상담 기록 관련 함수 모음: users/{uid}/counselingRecords/{recordId} 에 저장해요.
// 일기와 달리 같은 날 상담이 여러 번 있을 수 있어서, 문서 이름(id)은 Firestore가 자동으로 만들어요.

import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc } from "firebase/firestore";
import type { CounselingRecord } from "../data/types";
import { auth, db } from "../lib/firebase";

type CounselingData = Omit<CounselingRecord, "id">;

// users/{uid}/counselingRecords 위치
function recordsRef(uid: string) {
  return collection(db, "users", uid, "counselingRecords");
}

function myUid(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  return user.uid;
}

// 내 상담 기록 지켜보기 (최신 날짜 먼저). 저장·수정하면 자동으로 다시 불려요.
// 돌려받은 함수를 부르면 감시 종료
export function watchMyCounseling(
  uid: string,
  onChange: (list: CounselingRecord[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const q = query(recordsRef(uid), orderBy("date", "desc"));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((s) => ({ ...(s.data() as CounselingData), id: s.id }))),
    (error) => onError?.(error),
  );
}

// 새 id 미리 만들기 (인터넷 없이도 바로 만들어져요). 화면이 저장 직후 id를 써야 해서 따로 둬요
export function newCounselingId(): string {
  return doc(recordsRef(myUid())).id;
}

// 상담 기록 저장 (새 기록·수정 모두). id 문서에 덮어써요
export async function saveCounseling(r: CounselingRecord): Promise<void> {
  const { id, ...data } = r;
  await setDoc(doc(recordsRef(myUid()), id), data);
}

// 상담 기록 삭제
export async function deleteCounseling(id: string): Promise<void> {
  await deleteDoc(doc(recordsRef(myUid()), id));
}
