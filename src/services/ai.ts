// src/services/ai.ts
// AI(Gemini) 기능을 부르는 함수 모음. Gemini는 앱이 아니라 서버 함수(functions/index.js)가 불러요.
// - 일기 한 줄 정리: 일기를 저장하면 서버가 자동으로 만들어요 (여기서 부를 필요 없음)
// - 상담 준비 리포트: 감정 흐름 + 이야기해 볼 것 → generateReport

import { httpsCallable } from "firebase/functions";
import type { ReportAI } from "../data/types";
import { functions } from "../lib/firebase";

const generateReportFn = httpsCallable<{ force?: boolean }, ReportAI>(functions, "generateReport");

// force=true면 오늘 만든 결과가 있어도 새로 만들어요 (하루 10번까지)
export async function getReportAI(force = false): Promise<ReportAI> {
  const res = await generateReportFn({ force });
  return res.data;
}
