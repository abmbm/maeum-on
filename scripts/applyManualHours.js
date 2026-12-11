// scripts/applyManualHours.js
// 사람이 직접 확인한 운영시간(scripts/manualHours.json)을 places.json 에 넣어요.
// 실행: node scripts/applyManualHours.js   → 그다음 Firestore 반영: node scripts/seedPlaces.js
// - 기관 id와 이름이 둘 다 맞을 때만 넣어요 (id를 잘못 적어 다른 병원에 들어가는 일 방지)

const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "places.json");
const manual = JSON.parse(fs.readFileSync(path.join(__dirname, "manualHours.json"), "utf8"));
const places = JSON.parse(fs.readFileSync(FILE, "utf8"));

let done = 0;
for (const [id, m] of Object.entries(manual)) {
  if (id.startsWith("_")) continue;
  const p = places.find((x) => x.id === id);
  if (!p) {
    console.log(`  ! ${id}: places.json 에 없는 id`);
    continue;
  }
  if (p.name !== m.name) {
    console.log(`  ! ${id}: 이름이 달라요 (places.json "${p.name}" / 입력 "${m.name}") → 건너뜀`);
    continue;
  }
  p.hours = m.hours;
  p.nightWeekend = m.nightWeekend;
  done++;
  console.log(`  ✓ ${id} ${p.name}: ${m.hours}`);
}
fs.writeFileSync(FILE, JSON.stringify(places, null, 2) + "\n");
console.log(`\n${done}곳 넣었어요. Firestore 반영: node scripts/seedPlaces.js`);
