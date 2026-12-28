import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import { getJapanTime, toDateString } from "@/lib/utils/date";
import { fetchOfficialSessions, shouldAddSession } from "./official-schedule";
import type { SyncResult } from "./sync-bills";

/**
 * 区議会の公式日程から会期（diet_sessions）を登録・更新する。
 * トップの「本日は会期中／閉会中」は会期の日付で決まるため、
 * 日程が公表されれば手入力なしで表示が切り替わる。
 * 既存行は名前か slug で照合し、日付だけを直す。is_active や slug は書き換えない。
 * 新しく足す会期の決まりは shouldAddSession を参照。
 */
export async function syncSetagayaSessions(): Promise<SyncResult> {
  const sessions = await fetchOfficialSessions();
  const supabase = createAdminClient();
  const { data: existing, error: readError } = await supabase
    .from("diet_sessions")
    .select("id,name,slug,start_date,end_date");
  if (readError)
    throw new Error(`会期の照合に失敗しました: ${readError.message}`);
  const rows = existing ?? [];
  const today = toDateString(getJapanTime());
  // 登録済みのいちばん新しい会期の終わり。足した会期もここに含め、同じ回の中でも順に判定する
  let latestRegisteredEnd =
    rows
      .map((r) => r.end_date)
      .sort()
      .at(-1) ?? null;

  const counters: SyncResult = {
    checked: sessions.length,
    created: 0,
    updated: 0,
    skipped: 0,
  };
  for (const session of sessions) {
    const row = rows.find(
      (r) => r.slug === session.slug || r.name === session.name
    );
    if (row) {
      if (
        row.start_date === session.startDate &&
        row.end_date === session.endDate
      ) {
        counters.skipped++;
        continue;
      }
      const { error } = await supabase
        .from("diet_sessions")
        .update({ start_date: session.startDate, end_date: session.endDate })
        .eq("id", row.id);
      if (error)
        throw new Error(
          `${session.name} の更新に失敗しました: ${error.message}`
        );
      counters.updated++;
      continue;
    }
    if (!shouldAddSession(session, today, latestRegisteredEnd)) {
      counters.skipped++;
      continue;
    }
    const { error } = await supabase.from("diet_sessions").insert({
      name: session.name,
      slug: session.slug,
      start_date: session.startDate,
      end_date: session.endDate,
    });
    if (error) {
      // 同時実行で同じ slug が先に入った場合は重複を作らない
      if (error.code === "23505") {
        counters.skipped++;
        continue;
      }
      throw new Error(`${session.name} の登録に失敗しました: ${error.message}`);
    }
    counters.created++;
    if (!latestRegisteredEnd || session.endDate > latestRegisteredEnd)
      latestRegisteredEnd = session.endDate;
  }
  return counters;
}
