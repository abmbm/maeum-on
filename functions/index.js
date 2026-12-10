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
const { onCall, HttpsError } = require("firebase-functions/v2/https");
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
- 메모가 짧거나 없으면 감정·강도·활동만으로 짧게 써. 내용을 덧붙이려고 고민하지 말고 바로 답해.
- 따옴표, 이모지, 머리말 없이 문장만 출력해.`;

let coldStart = true; // 서버가 새로 켜진 뒤 첫 실행인지 (느린 원인 확인용 로그)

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

// meta를 넘기면 걸린 시간(ms)과 토큰 사용량을 채워 줘요 (로그용)
async function askGemini(apiKey, userText, systemPrompt = SYSTEM_PROMPT, wantJson = false, meta = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const generationConfig = { maxOutputTokens: wantJson ? 2048 : 1024 };
  // 한 줄 정리는 생각(thinking)을 최소로 해서 빨리 답하게 해요
  if (!wantJson) generationConfig.thinkingConfig = { thinkingLevel: "MINIMAL" };
  const startedAt = Date.now();
  if (wantJson) generationConfig.responseMimeType = "application/json";
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig,
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini 응답 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const json = await res.json();
  meta.geminiMs = Date.now() - startedAt;
  meta.usage = json?.usageMetadata;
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
  if (wantJson) return text;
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

    const wasCold = coldStart;
    coldStart = false;
    const startedAt = Date.now();
    const meta = {};
    let update;
    try {
      const summary = await askGemini(GEMINI_API_KEY.value(), buildUserText(after), SYSTEM_PROMPT, false, meta);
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

    // 느린 원인 확인용: 저장→함수 도착(waitMs), Gemini(geminiMs), 전체(totalMs), 서버 새로 켜짐(coldStart)
    logger.info("한 줄 정리 시간", {
      memoLength: (after.memo || "").length,
      coldStart: wasCold,
      waitMs: event.time ? startedAt - Date.parse(event.time) : null,
      geminiMs: meta.geminiMs,
      totalMs: Date.now() - startedAt,
      thoughtsTokens: meta.usage?.thoughtsTokenCount ?? 0,
      outputTokens: meta.usage?.candidatesTokenCount ?? 0,
    });
  },
);

// ─────────────────────────────────────────────────────────────
// [상담 준비 리포트 AI] ② 감정 흐름 + ③ 이번 상담에서 이야기해 볼 것
// 앱의 리포트 화면이 부르면(httpsCallable "generateReport") 최근 14일 일기와 지난 상담 메모로 만들어요.
// 같은 날·같은 기록이면 저장해 둔 결과를 다시 써서 Gemini를 여러 번 부르지 않아요.
//   저장 위치: users/{uid}/aiReports/{오늘 날짜}
// ─────────────────────────────────────────────────────────────

const REPORT_DAYS = 14;
const REPORT_MIN_DIARIES = 2; // 이보다 기록이 적으면 AI를 부르지 않아요
const REPORT_DAILY_LIMIT = 10; // 한 사람이 하루에 새로 만들 수 있는 횟수 (요금 보호)

const REPORT_PROMPT = `너는 감정 기록 앱 '마음온'의 상담 준비 도우미야.
사용자가 최근 2주 동안 남긴 감정 기록과 지난 상담 메모를 읽고, 다음 상담을 준비하도록 정리해 줘.

반드시 아래 JSON 모양으로만 답해:
{"flow": "감정 흐름 정리 2~3문장", "topics": ["이야기해 볼 것 1", "이야기해 볼 것 2", "이야기해 볼 것 3"]}

규칙:
- flow: 2주 동안 감정이 어떻게 달라졌는지, 자주 나온 감정·활동이 무엇인지 기록에 근거해 해요체로 정리해.
- topics: 상담에서 사용자가 직접 꺼내 볼 만한 이야기 3개. "~에 대해 이야기해 보기"처럼 사용자가 말할 주제로 써. 각 40자 안팎.
- 지난 상담의 "다음에 말할 것"이 있으면 topics에 자연스럽게 반영해.
- 기록에 있는 내용만 써. 없는 사실이나 원인을 지어내지 마.
- 진단, 병명, 치료·약에 대한 조언, 평가, 훈계를 하지 마. 약 이야기는 "약 복용 기록" 같은 사실만 말해.
- 이모지와 따옴표 없이.`;

// 한국 시간 기준 날짜 "2026-11-28"
function seoulDateKey(date = new Date()) {
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
}

function parseReportJson(text) {
  const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  const obj = JSON.parse(cleaned);
  const flow = typeof obj.flow === "string" ? obj.flow.trim() : "";
  const topics = Array.isArray(obj.topics)
    ? obj.topics.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim()).slice(0, 3)
    : [];
  if (!flow || topics.length === 0) throw new Error("리포트 JSON 모양이 달라요");
  return { flow, topics };
}

exports.generateReport = onCall(
  { region: "asia-northeast3", secrets: [GEMINI_API_KEY], maxInstances: 5 },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
    const force = request.data?.force === true;

    const today = seoulDateKey();
    const from = seoulDateKey(new Date(Date.now() - (REPORT_DAYS - 1) * 24 * 60 * 60 * 1000));
    const userRef = db.collection("users").doc(uid);

    // 최근 14일 일기 (오래된 날 → 오늘)
    const diarySnap = await userRef
      .collection("diaries")
      .where("date", ">=", from)
      .where("date", "<=", today)
      .orderBy("date", "asc")
      .get();
    const diaries = diarySnap.docs.map((d) => d.data());

    if (diaries.length < REPORT_MIN_DIARIES) {
      return { flow: "", topics: [], createdAt: today, notEnough: true };
    }

    // 가장 최근 상담 기록
    const counselingSnap = await userRef
      .collection("counselingRecords")
      .orderBy("date", "desc")
      .limit(1)
      .get();
    const lastCounseling = counselingSnap.empty ? null : counselingSnap.docs[0].data();

    const lines = diaries.map((d) => {
      const emotion = EMOTION_LABELS[d.emotion] || "보통";
      const tags = Array.isArray(d.tags) && d.tags.length ? d.tags.join(", ") : "-";
      const memo = (d.memo || "").trim().replace(/\s+/g, " ").slice(0, 200) || "-";
      return `${d.date} | ${emotion} ${d.intensity ?? 0}/5 | 활동: ${tags} | 메모: ${memo}`;
    });
    const counselingText = lastCounseling
      ? `지난 상담(${lastCounseling.date})\n- 얻은 것: ${(lastCounseling.insight || "-").slice(0, 300)}\n- 다음에 말할 것: ${(lastCounseling.nextTopics || "-").slice(0, 300)}`
      : "지난 상담 기록 없음";
    const userText = `[최근 ${REPORT_DAYS}일 감정 기록 ${diaries.length}일]\n${lines.join("\n")}\n\n[${counselingText}]`;

    // 기록이 그대로면 오늘 저장해 둔 결과를 그대로 돌려줘요
    const source = JSON.stringify({ lines, counselingText });
    const cacheRef = userRef.collection("aiReports").doc(today);
    const cached = await cacheRef.get();
    const cachedData = cached.exists ? cached.data() : null;
    if (cachedData?.flow && cachedData.source === source && !force) {
      return { flow: cachedData.flow, topics: cachedData.topics, createdAt: today, notEnough: false };
    }
    const count = cachedData?.count ?? 0;
    if (count >= REPORT_DAILY_LIMIT) {
      if (cachedData?.flow) {
        return { flow: cachedData.flow, topics: cachedData.topics, createdAt: today, notEnough: false };
      }
      throw new HttpsError("resource-exhausted", "오늘은 리포트를 더 만들 수 없어요. 내일 다시 시도해 주세요.");
    }

    let result;
    try {
      const text = await askGemini(GEMINI_API_KEY.value(), userText, REPORT_PROMPT, true);
      result = parseReportJson(text);
    } catch (error) {
      logger.error("리포트 AI 실패", { uid, error: String(error) });
      throw new HttpsError("internal", "AI 리포트를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
    }

    await cacheRef.set({
      flow: result.flow,
      topics: result.topics,
      source,
      count: count + 1,
      createdAt: FieldValue.serverTimestamp(),
    });
    return { ...result, createdAt: today, notEnough: false };
  },
);

// ─────────────────────────────────────────────────────────────
// [약 이름 검색] 감정 기록의 '약 복용' 태그에서 먹은 약을 정확한 이름으로 고르게 도와줘요.
// - 식약처 '의약품 제품 허가정보' 공공데이터에서 이름만 찾아요 (효능·부작용 같은 의학 정보는 보여주지 않아요)
// - 공공데이터 키는 앱에 넣지 않고 서버 비밀값(DATA_GO_KR_KEY)에만 둬요
//   설정: npx firebase-tools functions:secrets:set DATA_GO_KR_KEY
// ─────────────────────────────────────────────────────────────

const DATA_GO_KR_KEY = defineSecret("DATA_GO_KR_KEY");
const MED_PATH = "apis.data.go.kr/1471000/DrugPrdtPrmsnInfoService08/getDrugPrdtPrmsnInq08";
const medCache = new Map(); // 같은 검색어는 서버가 켜져 있는 동안 다시 묻지 않아요

exports.searchMedicine = onCall(
  { region: "asia-northeast3", secrets: [DATA_GO_KR_KEY], maxInstances: 5 },
  async (request) => {
    if (!request.auth?.uid) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
    const query = String(request.data?.query ?? "").trim().slice(0, 30);
    if (query.length < 2) return { items: [] };
    if (medCache.has(query)) return { items: medCache.get(query) };

    const params = new URLSearchParams({
      serviceKey: DATA_GO_KR_KEY.value().trim(), // 붙여넣을 때 들어간 줄바꿈·공백 제거
      type: "json",
      pageNo: "1",
      numOfRows: "30",
      item_name: query,
    });
    // 공공데이터 서버가 https 연결을 거절할 때가 있어서, 실패하면 http로 한 번 더 시도해요
    let json;
    let lastError;
    for (const scheme of ["https", "http"]) {
      try {
        const res = await fetch(`${scheme}://${MED_PATH}?${params}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) throw new Error(`식약처 응답 ${res.status}: ${(await res.text()).slice(0, 200)}`);
        json = await res.json();
        break;
      } catch (error) {
        lastError = error;
        logger.warn("약 이름 검색 시도 실패", {
          scheme,
          error: String(error),
          cause: String(error?.cause?.code ?? error?.cause ?? ""),
        });
      }
    }
    if (!json) {
      logger.error("약 이름 검색 실패", { query, error: String(lastError) });
      throw new HttpsError("unavailable", "약 이름을 찾지 못했어요. 잠시 후 다시 시도해 주세요.");
    }

    const raw = json?.body?.items ?? [];
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.item) ? raw.item : raw?.item ? [raw.item] : [];
    const seen = new Set();
    const items = [];
    for (const it of list) {
      const name = String(it?.ITEM_NAME ?? "").trim();
      if (!name || seen.has(name)) continue;
      if (it?.CANCEL_NAME && it.CANCEL_NAME !== "정상") continue; // 허가 취소된 약은 빼요
      seen.add(name);
      items.push({ name, company: String(it?.ENTP_NAME ?? "").trim(), seq: String(it?.ITEM_SEQ ?? "") });
      if (items.length >= 15) break;
    }
    medCache.set(query, items);
    return { items };
  },
);
