import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import articlesJson from "../content/ai-articles.json";
import {
  canWriteAiArticle,
  parseAiArticles,
  toBillContentRows,
  toSubmittedDate,
} from "../shared/ai-articles";
import type { SyncResult } from "./sync-bills";

/**
 * Claude が公式資料から書いた解説（content/ai-articles.json）をデータベースに入れ、
 * 「AIが作成した記事」として公開する。人が書いた記事は上書きしない。
 * 議案と会期は先に取り込んである前提なので、議案の取り込みの後に呼ぶ。
 */
export async function syncAiArticles(): Promise<SyncResult> {
  const articles = parseAiArticles(articlesJson);
  const supabase = createAdminClient();
  const { data: bills, error: billError } = await supabase
    .from("bills")
    .select("id,slug,article_kind,published_at,bill_contents(id)")
    .in(
      "slug",
      articles.map((article) => article.billSlug)
    );
  if (billError)
    throw new Error(`記事の議案の照合に失敗しました: ${billError.message}`);
  const { data: sessions, error: sessionError } = await supabase
    .from("diet_sessions")
    .select("id,name");
  if (sessionError)
    throw new Error(`記事の会期の照合に失敗しました: ${sessionError.message}`);

  const counters: SyncResult = {
    checked: articles.length,
    created: 0,
    updated: 0,
    skipped: 0,
  };
  for (const article of articles) {
    const bill = bills?.find((row) => row.slug === article.billSlug);
    if (
      !bill ||
      !canWriteAiArticle({
        article_kind: bill.article_kind,
        contentCount: bill.bill_contents.length,
      })
    ) {
      counters.skipped++;
      console.warn(`AI article skipped: ${article.billSlug}`);
      continue;
    }
    const { error: contentError } = await supabase
      .from("bill_contents")
      .upsert(toBillContentRows(article, bill.id), {
        onConflict: "bill_id,difficulty_level",
      });
    if (contentError)
      throw new Error(
        `記事の本文を保存できませんでした（${article.billSlug}）: ${contentError.message}`
      );
    const sessionId = sessions?.find(
      (session) => session.name === article.session
    )?.id;
    const { error: updateError } = await supabase
      .from("bills")
      .update({
        article_kind: "ai_generated",
        is_review_completed: false,
        publish_status: "published",
        published_at: bill.published_at ?? new Date().toISOString(),
        submitted_date: toSubmittedDate(article.decidedDate),
        // 会期が見つからないときは、付いている会期をそのまま残す
        ...(sessionId ? { diet_session_id: sessionId } : {}),
      })
      .eq("id", bill.id);
    if (updateError)
      throw new Error(
        `記事を公開できませんでした（${article.billSlug}）: ${updateError.message}`
      );
    if (bill.bill_contents.length === 0) counters.created++;
    else counters.updated++;
  }
  return counters;
}
