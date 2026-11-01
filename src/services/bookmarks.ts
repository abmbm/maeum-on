// src/services/bookmarks.ts
// 즐겨찾기한 기관 id 목록: users/{uid} 문서의 bookmarks 칸에 저장해요.
// users/{uid}는 본인만 읽고 쓸 수 있어서, 보안 규칙을 따로 바꾸지 않아도 돼요.

import { arrayRemove, arrayUnion, doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

function myDocRef() {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");
  return doc(db, "users", user.uid);
}

// 내 즐겨찾기 목록 한 번 불러오기 (아직 없으면 빈 목록)
export async function getMyBookmarks(): Promise<string[]> {
  const snap = await getDoc(myDocRef());
  return (snap.data()?.bookmarks as string[] | undefined) ?? [];
}

// 즐겨찾기 추가·해제. 목록 전체를 덮어쓰지 않고 그 기관 id만 넣거나 빼요
export async function setBookmark(placeId: string, on: boolean): Promise<void> {
  await setDoc(
    myDocRef(),
    { bookmarks: on ? arrayUnion(placeId) : arrayRemove(placeId) },
    { merge: true },
  );
}
