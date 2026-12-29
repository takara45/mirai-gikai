import { z } from "zod";

const OFFICIAL_URL = /^https:\/\/www\.city\.setagaya\.lg\.jp\//;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Claude が公式資料から書いた解説記事 1 本分。
 * content/ai-articles.json に並べ、毎日の取り込みでデータベースに入れる。
 */
export const aiArticleSchema = z.object({
  /** 取り込み済みの議案の slug（例: setagaya-r8-3-special-bill-116） */
  billSlug: z
    .string()
    .regex(/^setagaya-r\d+-\d+-(regular|special)-(bill|member)-\d+$/),
  /** 会期名（例: 令和8年第3回臨時会）。会期との紐付けに使う */
  session: z.string().regex(/^令和\d+年第\d+回(定例会|臨時会)$/),
  /** 議決日（YYYY-MM-DD）。カードの日付に出る */
  decidedDate: z.string().regex(ISO_DATE),
  title: z.string().min(1).max(60),
  summary: z.string().min(1).max(200),
  /** 本文（Markdown） */
  content: z.string().min(1),
  /** 根拠にした区の公式資料の URL */
  sources: z.array(z.string().regex(OFFICIAL_URL)).min(1),
});

export type AiArticle = z.infer<typeof aiArticleSchema>;

/**
 * 記事ファイルの中身を確かめる。形が違う記事や同じ議案の重複があれば、
 * 一部だけ入れることはせず、まとめてエラーにする。
 */
export function parseAiArticles(json: unknown): AiArticle[] {
  const articles = z.array(aiArticleSchema).parse(json);
  const seen = new Set<string>();
  for (const article of articles) {
    if (seen.has(article.billSlug))
      throw new Error(`同じ議案の記事が2本あります: ${article.billSlug}`);
    seen.add(article.billSlug);
  }
  return articles;
}

const DIFFICULTY_LEVELS = ["normal", "hard"] as const;

/**
 * 記事を bill_contents の行にする。一覧は難易度ごとに記事を探すので、
 * 「やさしい」「くわしい」の両方に同じ本文を入れる。
 */
export function toBillContentRows(article: AiArticle, billId: string) {
  return DIFFICULTY_LEVELS.map((difficulty_level) => ({
    bill_id: billId,
    difficulty_level,
    title: article.title,
    summary: article.summary,
    content: article.content,
  }));
}

/** 議決日を、カードの日付に使う日時（日本時間の0時）にする */
export function toSubmittedDate(decidedDate: string): string {
  return `${decidedDate}T00:00:00+09:00`;
}

/**
 * 記事を入れてよい議案かを決める。人が書いた記事（standard で本文あり）は
 * 上書きしない。
 */
export function canWriteAiArticle(bill: {
  article_kind: "standard" | "ai_generated";
  contentCount: number;
}): boolean {
  return bill.article_kind === "ai_generated" || bill.contentCount === 0;
}
