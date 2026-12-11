// scripts/addHours.js
// 심평원 '의료기관별상세정보서비스'로 정신건강의학과의 운영시간을 받아 scripts/places.json 의 hours 에 넣어요.
// 실행:  node --env-file=.env scripts/addHours.js           (미리보기만, 파일 안 바꿈)
//        node --env-file=.env scripts/addHours.js --write   (places.json 에 저장)
// 그다음 Firestore 반영: node scripts/seedPlaces.js
// - 심평원에 진료시간이 없는 기관은 그대로 "운영시간은 전화로 확인해 주세요" 로 둬요 (확인 안 된 정보는 넣지 않기)

const fs = require("fs");
const path = require("path");

const KEY = process.env.HIRA_API_KEY;
if (!KEY) {
  console.error(".env 에 HIRA_API_KEY 가 없어요.");
  process.exit(1);
}
const WRITE = process.argv.includes("--write");
const FILE = path.join(__dirname, "places.json");
const BASE = "https://apis.data.go.kr/B551182";

async function getJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(40000) });
      const text = await res.text();
      return JSON.parse(text);
    } catch (e) {
      if (i === tries - 1) throw e;
    }
  }
}

const itemsOf = (j) => {
  const raw = j?.response?.body?.items?.item;
  return Array.isArray(raw) ? raw : raw ? [raw] : [];
};

// "0930" → "09:30"
const hm = (v) => {
  const s = String(v ?? "").replace(/\D/g, "").padStart(4, "0");
  return s === "0000" || !v ? null : `${s.slice(0, 2)}:${s.slice(2)}`;
};

// 심평원 진료시간 → "평일 09:30~18:30 · 토 10:00~14:00 · 일 휴진"
function formatHours(d) {
  const days = [
    ["월", "Mon"], ["화", "Tue"], ["수", "Wed"], ["목", "Thu"], ["금", "Fri"], ["토", "Sat"], ["일", "Sun"],
  ];
  const t = days.map(([ko, en]) => {
    const s = hm(d[`trmt${en}Start`]);
    const e = hm(d[`trmt${en}End`]);
    return { ko, text: s && e ? `${s}~${e}` : null, end: e };
  });
  if (t.every((x) => !x.text)) return null;

  const parts = [];
  const weekdays = t.slice(0, 5);
  const allSame = weekdays.every((x) => x.text && x.text === weekdays[0].text);
  if (allSame) parts.push(`평일 ${weekdays[0].text}`);
  else weekdays.forEach((x) => parts.push(`${x.ko} ${x.text ?? "휴진"}`));
  parts.push(`토 ${t[5].text ?? "휴진"}`);
  parts.push(`일 ${t[6].text ?? "휴진"}`);
  // 점심시간 글자 모양이 병원마다 달라서 맞춰요: "12시30분~13시30분" → "12:30~13:30"
  const lunch = d.lunchWeek
    ? String(d.lunchWeek)
        .replace(/(\d{1,2})시\s*(\d{2})분/g, (_, h, m) => `${h.padStart(2, "0")}:${m}`)
        .replace(/^시간\s*/, "")
        .replace(/\s+/g, " ")
        .trim()
    : "";
  if (lunch) parts.push(`점심 ${lunch}`);
  return {
    hours: parts.join(" · "),
    // 토·일 진료가 있거나 평일 저녁 8시 이후까지 하면 '야간·주말'
    nightWeekend:
      Boolean(t[5].text || t[6].text) || weekdays.some((x) => x.end && x.end >= "20:00"),
  };
}

async function findYkiho(p) {
  const q = new URLSearchParams({ serviceKey: KEY, _type: "json", numOfRows: "10", pageNo: "1", yadmNm: p.name });
  const list = itemsOf(await getJson(`${BASE}/hospInfoServicev2/getHospBasisList?${q}`));
  // 이름이 같은 곳이 여럿이면 좌표가 가장 가까운 곳
  let best = null;
  let bestD = Infinity;
  for (const it of list) {
    const d = Math.hypot(Number(it.YPos) - p.lat, Number(it.XPos) - p.lng);
    if (d < bestD) {
      bestD = d;
      best = it;
    }
  }
  return best && bestD < 0.01 ? best.ykiho : null; // 약 1km 안에 있을 때만 같은 기관으로 봐요
}

async function main() {
  const places = JSON.parse(fs.readFileSync(FILE, "utf8"));
  const targets = places.filter((p) => p.type === "정신건강의학과");
  console.log(`정신건강의학과 ${targets.length}곳 확인 중… (심평원이 느려서 몇 분 걸려요)`);

  let found = 0;
  const queue = [...targets];
  const worker = async () => {
    while (queue.length) {
      const p = queue.shift();
      try {
        const ykiho = await findYkiho(p);
        if (!ykiho) {
          console.log(`  - ${p.id} ${p.name}: 심평원에서 못 찾음`);
          continue;
        }
        const q = new URLSearchParams({ serviceKey: KEY, _type: "json", ykiho });
        const d = itemsOf(await getJson(`${BASE}/MadmDtlInfoService2.8/getDtlInfo2.8?${q}`))[0];
        const r = d && formatHours(d);
        if (!r) {
          console.log(`  - ${p.id} ${p.name}: 진료시간 정보 없음`);
          continue;
        }
        found++;
        console.log(`  ✓ ${p.id} ${p.name}: ${r.hours}${r.nightWeekend ? "  [야간·주말]" : ""}`);
        if (WRITE) {
          p.hours = r.hours;
          p.nightWeekend = r.nightWeekend;
        }
      } catch (e) {
        console.log(`  ! ${p.id} ${p.name}: 오류 ${e.message}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);

  console.log(`\n운영시간을 찾은 곳: ${found} / ${targets.length}`);
  if (WRITE) {
    fs.writeFileSync(FILE, JSON.stringify(places, null, 2) + "\n");
    console.log(`places.json 에 저장했어요. Firestore 반영: node scripts/seedPlaces.js`);
  } else {
    console.log("미리보기였어요. 저장하려면 --write 를 붙여 다시 실행하세요.");
  }
}

main();
