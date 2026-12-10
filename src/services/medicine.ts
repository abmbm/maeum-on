// src/services/medicine.ts
// 약 이름 검색: 서버 함수(searchMedicine)가 식약처 공공데이터에서 이름만 찾아 줘요.
// 공공데이터 키는 앱에 넣지 않아요. 효능·부작용 같은 의학 정보는 다루지 않고, 기록용 이름만 써요.

import { httpsCallable } from "firebase/functions";
import type { MedicineItem } from "../data/types";
import { functions } from "../lib/firebase";

const searchFn = httpsCallable<{ query: string }, { items: MedicineItem[] }>(functions, "searchMedicine");

export async function searchMedicines(query: string): Promise<MedicineItem[]> {
  if (query.trim().length < 2) return [];
  const res = await searchFn({ query: query.trim() });
  return res.data.items;
}
