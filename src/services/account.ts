// src/services/account.ts
// 회원 탈퇴: 내 기록을 모두 지우고 계정을 삭제해요.
// 순서 (팀 결정 11/15):
//   1) 비밀번호로 본인 확인 (먼저 해야 기록만 지워지고 계정은 남는 일이 없어요)
//   2) 내가 쓴 후기는 지우지 않고 작성자(uid)만 지워 익명으로 남겨요 → 기관 성향 통계 유지
//   3) 내 일기·상담 기록·AI 리포트 → users/{uid} 문서 삭제
//   4) 계정 삭제

import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";

const MY_COLLECTIONS = ["diaries", "counselingRecords", "aiReports"];

// users/{uid}/{이름} 안의 문서를 400개씩 나눠 지워요 (한 번에 지울 수 있는 수 제한 때문)
async function deleteAllIn(uid: string, name: string) {
  const snap = await getDocs(collection(db, "users", uid, name));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

export async function deleteMyAccount(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error("로그인이 필요해요.");

  // 1) 본인 확인
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  const uid = user.uid;

  // 2) 내 후기 익명으로 (보안 규칙: 쓴 사람만 수정 가능 → 아직 로그인 상태라 통과)
  const myReviews = await getDocs(query(collection(db, "reviews"), where("uid", "==", uid)));
  await Promise.all(myReviews.docs.map((r) => updateDoc(r.ref, { uid: deleteField() })));

  // 3) 내 기록 삭제
  for (const name of MY_COLLECTIONS) await deleteAllIn(uid, name);
  await deleteDoc(doc(db, "users", uid));

  // 4) 계정 삭제 (로그인 상태가 풀리면서 앱이 로그인 화면으로 가요)
  await deleteUser(user);
}
