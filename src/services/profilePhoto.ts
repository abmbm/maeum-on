// src/services/profilePhoto.ts
// 프로필 사진: 갤러리에서 고른 사진을 이 휴대폰 안(앱 전용 폴더)에만 저장해요.
// - 서버(Firebase)에 올리지 않아서 다른 사람이 볼 수 없고, 다른 휴대폰에서는 기본 프로필(닉네임 첫 글자)로 보여요.
// - Firestore users/{uid}에는 "photo"라는 표시만 저장해요 (사진 자체는 저장 안 함).

import { File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

const fileFor = (uid: string) => new File(Paths.document, `profile-${uid}.jpg`);

// 저장해 둔 내 프로필 사진 주소 (없으면 null)
export function getProfilePhotoUri(uid: string): string | null {
  const f = fileFor(uid);
  return f.exists ? f.uri : null;
}

// 갤러리에서 사진 고르기 → 정사각형으로 자르기 → 앱 폴더에 저장. 취소하면 null
export async function pickProfilePhoto(uid: string): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (result.canceled || !result.assets?.[0]) return null;

  const dest = fileFor(uid);
  if (dest.exists) dest.delete();
  await new File(result.assets[0].uri).copy(dest);
  return dest.uri;
}

// 프로필 사진 지우기 (기본·캐릭터로 바꿀 때, 회원 탈퇴할 때)
export function deleteProfilePhoto(uid: string): void {
  const f = fileFor(uid);
  if (f.exists) f.delete();
}
