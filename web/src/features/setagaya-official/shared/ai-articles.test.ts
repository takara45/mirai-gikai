import { describe, expect, it } from "vitest";
import articlesJson from "../content/ai-articles.json";
import {
  type AiArticle,
  canWriteAiArticle,
  parseAiArticles,
  toBillContentRows,
  toSubmittedDate,
} from "./ai-articles";

const article: AiArticle = {
  billSlug: "setagaya-r8-3-special-bill-116",
  session: "令和8年第3回臨時会",
  decidedDate: "2026-12-22",
  title: "補正予算が可決",
  summary: "要約",
  content: "## 本文",
  sources: ["https://www.city.setagaya.lg.jp/documents/37772/116.pdf"],
};

describe("parseAiArticles", () => {
  it("リポジトリの記事ファイルは形が正しい", () => {
    expect(() => parseAiArticles(articlesJson)).not.toThrow();
  });

  it("正しい記事はそのまま返す", () => {
    expect(parseAiArticles([article])).toEqual([article]);
  });

  it("同じ議案の記事が2本あるとエラーにする", () => {
    expect(() => parseAiArticles([article, article])).toThrow("2本");
  });

  it("区の公式サイト以外の出典はエラーにする", () => {
    expect(() =>
      parseAiArticles([{ ...article, sources: ["https://example.com/a.pdf"] }])
    ).toThrow();
  });

  it("形の違う slug はエラーにする", () => {
    expect(() =>
      parseAiArticles([{ ...article, billSlug: "bill-116" }])
    ).toThrow();
  });
});

describe("toBillContentRows", () => {
  it("やさしい・くわしいの両方に同じ本文の行を作る", () => {
    const rows = toBillContentRows(article, "bill-id");
    expect(rows.map((row) => row.difficulty_level)).toEqual(["normal", "hard"]);
    for (const row of rows) {
      expect(row).toMatchObject({
        bill_id: "bill-id",
        title: article.title,
        summary: article.summary,
        content: article.content,
      });
    }
  });
});

describe("toSubmittedDate", () => {
  it("議決日を日本時間の0時にする", () => {
    expect(new Date(toSubmittedDate("2026-12-22")).toISOString()).toBe(
      "2026-12-21T15:00:00.000Z"
    );
  });
});

describe("canWriteAiArticle", () => {
  it("本文のない議案には書ける", () => {
    expect(
      canWriteAiArticle({ article_kind: "standard", contentCount: 0 })
    ).toBe(true);
  });

  it("AI記事は書き直せる", () => {
    expect(
      canWriteAiArticle({ article_kind: "ai_generated", contentCount: 2 })
    ).toBe(true);
  });

  it("人が書いた記事は上書きしない", () => {
    expect(
      canWriteAiArticle({ article_kind: "standard", contentCount: 2 })
    ).toBe(false);
  });
});
