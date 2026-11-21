// functions/index.js
// 마음온 Cloud Functions (서버에서 실행돼요. 앱에는 들어가지 않아요)
//
// [AI 한 줄 정리] 일기가 저장·수정되면 자동으로 실행돼서
// Gemini로 그날 기록을 한 문장으로 정리하고, 같은 일기 문서의 aiSummary 칸에 써 넣어요.
// 앱은 이미 일기를 실시간으로 지켜보고 있어서(onSnapshot), 앱 코드를 안 고쳐도 화면에 바로 떠요.
//
// Gemini 키는 코드나 .env가 아니라 Firebase 비밀값(GEMINI_API_KEY)에 넣어요.
//   설정: npx firebase-tools functions:secrets:set GEMINI_API_KEY

const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");

// 모델 이름은 여기만 바꾸면 돼요 (2026-11 기준 안정판 Flash-Lite: 빠르고 저렴)
const GEMINI_MODEL = "gemini-3.5-flash-lite";

const EMOTION_LABELS = {
  joy: "기쁨",
  calm: "평온",
  neutral: "보통",
  tired: "지침",
  anxious: "불안",
  sad: "슬픔",
  angry: "화남",
};

// 메모에 이런 말이 있으면 AI 문장과 상관없이 '도움이 필요할 때' 안내를 띄우도록 표시해요
const RISK_WORDS = [
  "죽고 싶",
  "죽고싶",
  "자살",
  "자해",
  "사라지고 싶",
  "사라지고싶",
  "없어지고 싶",
  "없어지고싶",
  "살기 싫",
  "살기싫",
  "끝내고 싶",
  "끝내고싶",
  "목숨",
];

const SYSTEM_PROMPT = `너는 감정 기록 앱 '마음온'의 기록 정리 도우미야.
사용자가 남긴 하루 기록(감정, 강도, 활동 태그, 메모)을 읽고, 그날을 한 문장으로 정리해.

규칙:
- 한국어 해요체로, 따뜻하고 담백하게 한 문장만 써. 50자 안팎.
- 기록에 있는 내용만 써. 없는 사실이나 원인을 지어내지 마.
- 진단, 병명, 치료·약에 대한 조언, 평가, 훈계를 하지 마.
- "~한 하루였어요"처럼 기록을 돌아보는 문장으로 써.
- 따옴표, 이모지, 머리말 없이 문장만 출력해.`;

// AI 정리에 쓰는 칸. 이 칸들이 바뀌었을 때만 새로 정리해요
function contentOf(d) {
  return JSON.stringify({
    emotion: d.emotion ?? "",
    intensity: d.intensity ?? 0,
    tags: d.tags ?? [],
    memo: d.memo ?? "",
  });
}

function hasRiskWords(text) {
  const t = (text || "").replace(/\s+/g, " ");
  return RISK_WORDS.some((w) => t.includes(w));
}

function buildUserText(d) {
  const emotion = EMOTION_LABELS[d.emotion] || "보통";
  const tags = Array.isArray(d.tags) && d.tags.length ? d.tags.join(", ") : "없음";
  const memo = (d.memo || "").trim().slice(0, 1000) || "(메모 없음)";
  return `날짜: ${d.date}\n감정: ${emotion} (강도 ${d.intensity ?? 0}/5)\n활동: ${tags}\n메모: ${memo}`;
}

async function askGemini(apiKey, userText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: { maxOutputTokens: 1024 },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini 응답 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim()
    .replace(/^["“”']+|["“”']+$/g, "");
  if (!text) {
    const reason = json?.candidates?.[0]?.finishReason || json?.promptFeedback?.blockReason;
    throw new Error(`Gemini 결과가 비어 있어요 (${reason || "이유 모름"})`);
  }
  return text.length > 120 ? `${text.slice(0, 118)}…` : text;
}

exports.summarizeDiary = onDocumentWritten(
  {
    document: "users/{uid}/diaries/{diaryId}",
    region: "asia-northeast3",
    secrets: [GEMINI_API_KEY],
    maxInstances: 5, // 혹시 모를 폭주로 요금이 나오지 않게 동시 실행 수 제한
  },
  async (event) => {
    const after = event.data?.after?.data();
    if (!after) return; // 삭제된 경우

    const before = event.data?.before?.data();
    const changed = !before || contentOf(before) !== contentOf(after);

    // 내용이 그대로면 다시 만들지 않아요 (이 함수가 aiSummary를 써서 생긴 이벤트도 여기서 멈춰요 → 무한 반복 방지)
    if (!changed && (after.aiSummary || after.aiSummaryFailed)) return;
    // 새 문서인데 이미 정리가 있으면(날짜만 옮긴 경우) 그대로 둬요
    if (!before && after.aiSummary) return;

    const ref = event.data.after.ref;
    const snapshot = contentOf(after);
    const needsHelp = hasRiskWords(after.memo);

    let update;
    try {
      const summary = await askGemini(GEMINI_API_KEY.value(), buildUserText(after));
      update = {
        aiSummary: summary,
        aiSummaryFailed: FieldValue.delete(),
        aiNeedsHelp: needsHelp,
      };
    } catch (error) {
      logger.error("AI 한 줄 정리 실패", { path: ref.path, error: String(error) });
      update = { aiSummaryFailed: true, aiNeedsHelp: needsHelp };
    }

    // 정리하는 사이에 사용자가 또 고쳤거나 지웠으면 옛 결과로 덮어쓰지 않아요
    await db.runTransaction(async (tx) => {
      const now = await tx.get(ref);
      if (!now.exists || contentOf(now.data()) !== snapshot) return;
      tx.update(ref, update);
    });
  },
);
