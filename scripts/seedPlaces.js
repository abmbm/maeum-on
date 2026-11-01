// scripts/seedPlaces.js
// scripts/places.json 의 기관들을 Firestore places 컬렉션에 한 번에 넣어요.
// 실행: node scripts/seedPlaces.js
// - 맨 위 폴더의 serviceAccountKey.json 을 써요 (절대 커밋 금지, .gitignore 에 있음)
// - 여러 번 실행해도 괜찮아요: 기관 정보만 덮어쓰고, 후기로 쌓인 성향 통계는 건드리지 않아요.

const path = require("path");
// firebase-admin 14부터는 admin.credential 대신 기능별로 나눠서 불러와요
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const places = require("./places.json");

initializeApp({
  credential: cert(require(path.join(__dirname, "..", "serviceAccountKey.json"))),
});
const db = getFirestore();

async function main() {
  const batch = db.batch();
  for (const { id, ...info } of places) {
    const ref = db.collection("places").doc(id);
    const snap = await ref.get();
    if (snap.exists) {
      batch.set(ref, info, { merge: true });
    } else {
      // 처음 넣을 때만 성향 통계를 빈 값으로 만들어요 (후기가 쌓이면 채워져요)
      batch.set(ref, { ...info, topTags: [], styleStats: [], styleCounts: {}, reviewCount: 0 });
    }
  }
  await batch.commit();
  console.log(`places 에 ${places.length}곳 저장 완료`);
}

main().catch((e) => {
  console.error("저장 실패:", e.message);
  process.exit(1);
});
