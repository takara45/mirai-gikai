import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import { fetchOfficialBills, type OfficialBill } from "./official-source";

export type SyncResult = {
  checked: number;
  created: number;
  updated: number;
  skipped: number;
};

function billStatus(
  result: string | null
): "introduced" | "enacted" | "rejected" {
  if (!result) return "introduced";
  if (/^((原案|修正)可決|可決|承認|同意|認定|採択)/.test(result))
    return "enacted";
  if (/^(否決|不承認|不同意|不認定|不採択)/.test(result)) return "rejected";
  return "introduced";
}

function statusNote(bill: OfficialBill): string {
  const decision = bill.result
    ? `・議決結果：${bill.result}`
    : "・審議結果未確認";
  const date = bill.decidedAt ? `（${bill.decidedAt}）` : "";
  return `${bill.session} ${bill.number}${decision}${date}`;
}

/**
 * 公式資料の事実情報だけを下書きに保存する。解説・賛否・公開フラグは触らない。
 * 既存の手入力レコードは、同じ公式URLと件名で一意に一致するときだけ再利用する。
 */
export async function syncSetagayaBills(): Promise<SyncResult> {
  const sourceBills = await fetchOfficialBills(3);
  const supabase = createAdminClient();
  const { data: existing, error: readError } = await supabase
    .from("bills")
    .select("id,slug,name,shugiin_url,publish_status,status,status_note")
    .range(0, 999);
  if (readError)
    throw new Error(`議案の照合に失敗しました: ${readError.message}`);
  if (existing?.length === 1000) {
    throw new Error("議案が1000件以上あり、重複照合を安全に行えません");
  }

  const rows = existing ?? [];
  const counters: SyncResult = {
    checked: sourceBills.length,
    created: 0,
    updated: 0,
    skipped: 0,
  };
  for (const bill of sourceBills) {
    const direct = rows.find((row) => row.slug === bill.key);
    const legacyMatches = rows.filter(
      (row) =>
        row.name === bill.title &&
        (row.shugiin_url === bill.documentUrl ||
          row.shugiin_url === bill.resultUrl)
    );
    const row =
      direct ?? (legacyMatches.length === 1 ? legacyMatches[0] : null);
    const nextStatus = billStatus(bill.result);
    const note = statusNote(bill);
    if (row) {
      // 既存の公開済み記事の解説や手入力の注記を上書きしない。
      const changes: {
        status?: typeof nextStatus;
        status_note?: string;
        shugiin_url?: string;
      } = {};
      if (bill.result && row.status !== nextStatus) changes.status = nextStatus;
      if (
        row.publish_status === "draft" &&
        row.slug === bill.key &&
        row.status_note !== note
      ) {
        changes.status_note = note;
      }
      if (row.slug === bill.key && !row.shugiin_url)
        changes.shugiin_url = bill.documentUrl;
      if (Object.keys(changes).length === 0) {
        counters.skipped++;
        continue;
      }
      const { error } = await supabase
        .from("bills")
        .update(changes)
        .eq("id", row.id);
      if (error)
        throw new Error(`${bill.key} の更新に失敗しました: ${error.message}`);
      counters.updated++;
      continue;
    }
    if (legacyMatches.length > 1) {
      // 曖昧な一致は重複を作らず、確認対象に残す。
      counters.skipped++;
      console.warn(`Ambiguous legacy bill: ${bill.key}`);
      continue;
    }
    const { data, error } = await supabase
      .from("bills")
      .insert({
        slug: bill.key,
        name: bill.title,
        common_name: bill.number,
        originating_house: bill.number.startsWith("議員提出") ? "HC" : "HR",
        proposal_type: bill.number.startsWith("議員提出") ? "member" : null,
        status: nextStatus,
        status_note: note,
        shugiin_url: bill.documentUrl,
        publish_status: "draft",
        is_review_completed: false,
      })
      .select("id,slug,name,shugiin_url,publish_status,status,status_note")
      .single();
    if (error) {
      // 並列実行による同一slugの挿入競合のみ冪等に扱う。
      if (error.code === "23505") {
        counters.skipped++;
        continue;
      }
      throw new Error(`${bill.key} の登録に失敗しました: ${error.message}`);
    }
    if (data) rows.push(data);
    counters.created++;
  }
  return counters;
}
