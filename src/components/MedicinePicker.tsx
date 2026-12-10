// [공통] 먹은 약 고르기 (감정 기록하기의 '약 복용' 태그를 고르면 펼쳐져요)
// - 약 이름을 2글자 이상 치면 식약처 허가 이름에서 찾아 보여주고, 눌러서 추가해요
// - 목록에 없으면 친 그대로 추가할 수도 있어요
// - 기록용 이름만 다뤄요. 효능·부작용 같은 의학 정보는 보여주지 않아요
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";
import type { MedicineItem } from "../data/types";

type Props = {
  value: string[];
  onChange: (names: string[]) => void;
  search: (query: string) => Promise<MedicineItem[]>;
};

export default function MedicinePicker({ value, onChange, search }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MedicineItem[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "failed">("idle");

  // 치는 걸 멈추고 0.4초 뒤에 검색 (글자마다 서버에 묻지 않게)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setStatus("loading");
      search(q)
        .then((items) => {
          if (cancelled) return;
          setResults(items);
          setStatus("done");
        })
        .catch((e) => {
          if (cancelled) return;
          console.warn("[약 이름 검색 실패]", e);
          setStatus("failed");
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // search는 화면이 다시 그려질 때마다 새로 만들어져서, 검색어가 바뀔 때만 다시 찾게 빼 둬요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const changeQuery = (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) {
      setResults([]);
      setStatus("idle");
    }
  };

  const add = (name: string) => {
    const n = name.trim();
    if (n && !value.includes(n)) onChange([...value, n]);
    changeQuery("");
  };
  const remove = (name: string) => onChange(value.filter((v) => v !== name));

  const q = query.trim();
  const showTyped = q.length >= 2 && status !== "loading" && !results.some((r) => r.name === q);

  return (
    <View style={styles.box}>
      <Text style={styles.title}>💊 먹은 약 (선택)</Text>

      {/* 고른 약 */}
      {value.length > 0 && (
        <View style={styles.chips}>
          {value.map((name) => (
            <View key={name} style={styles.chip}>
              <Text style={styles.chipText} numberOfLines={1}>
                {name}
              </Text>
              <Pressable onPress={() => remove(name)} hitSlop={8} accessibilityLabel={`${name} 빼기`}>
                <Ionicons name="close" size={14} color={colors.textSub} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* 검색칸 */}
      <View style={styles.search}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          style={styles.input}
          placeholder="약 이름 2글자 이상 (예: 렉사프로)"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={changeQuery}
          returnKeyType="done"
          onSubmitEditing={() => q.length >= 2 && add(results[0]?.name ?? q)}
        />
        {status === "loading" && <ActivityIndicator size="small" color={colors.textMuted} />}
      </View>

      {/* 검색 결과 */}
      {q.length >= 2 && (
        <View style={styles.results}>
          {results.slice(0, 6).map((r) => (
            <Pressable
              key={r.seq || r.name}
              style={({ pressed }) => [styles.resultRow, pressed && { opacity: 0.6 }]}
              onPress={() => add(r.name)}
            >
              <Text style={styles.resultName} numberOfLines={1}>
                {r.name}
              </Text>
              {r.company ? <Text style={styles.resultCompany}>{r.company}</Text> : null}
            </Pressable>
          ))}
          {status === "done" && results.length === 0 && (
            <Text style={styles.hint}>찾는 약이 없어요.</Text>
          )}
          {status === "failed" && (
            <Text style={styles.hint}>지금은 검색이 안 돼요. 이름을 그대로 추가할 수 있어요.</Text>
          )}
          {showTyped && (
            <Pressable style={styles.resultRow} onPress={() => add(q)}>
              <Text style={styles.addTyped}>{`"${q}" 그대로 추가`}</Text>
            </Pressable>
          )}
        </View>
      )}

      <Text style={styles.note}>
        약 이름만 기록해요. 복용 방법이나 바꾸는 건 꼭 의사·약사와 상의해 주세요.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: 12,
    padding: 14,
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  title: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "100%",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  chipText: { flexShrink: 1, fontSize: fontSize.small, color: colors.text },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, height: "100%", fontSize: fontSize.body - 1, color: colors.text },
  results: { gap: 2 },
  resultRow: { paddingVertical: 8, paddingHorizontal: 4 },
  resultName: { fontSize: fontSize.small + 1, color: colors.text },
  resultCompany: { fontSize: fontSize.tiny, color: colors.textMuted, marginTop: 2 },
  addTyped: { fontSize: fontSize.small, fontWeight: "700", color: colors.primaryDark },
  hint: { fontSize: fontSize.small, color: colors.textMuted, paddingHorizontal: 4 },
  note: { fontSize: fontSize.tiny, lineHeight: 16, color: colors.textMuted },
});
