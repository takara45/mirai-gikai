import { describe, expect, it } from "vitest";
import { buildBillChatSystemHardPrompt } from "./bill-chat-system-hard";

describe("buildBillChatSystemHardPrompt", () => {
  it("4つのパラメータがプロンプトに埋め込まれる", () => {
    const result = buildBillChatSystemHardPrompt(
      "テスト法案名",
      "テスト法案タイトル",
      "テスト法案要約",
      "テスト法案詳細"
    );

    expect(result).toContain("テスト法案名");
    expect(result).toContain("テスト法案タイトル");
    expect(result).toContain("テスト法案要約");
    expect(result).toContain("テスト法案詳細");
  });

  it("難易度「難しい」セクションが含まれる", () => {
    const result = buildBillChatSystemHardPrompt("a", "b", "c", "d");

    expect(result).toContain("回答の難易度：難しい");
    expect(result).toContain("専門用語を正確に使用");
  });

  it("みらい議会の説明が含まれる", () => {
    const result = buildBillChatSystemHardPrompt("a", "b", "c", "d");

    expect(result).toContain("みらい議会");
    expect(result).toContain("チームみらい");
  });

  it("knowledgeSource を渡すと <knowledge_source> セクションが含まれる", () => {
    const result = buildBillChatSystemHardPrompt(
      "a",
      "b",
      "c",
      "d",
      "補足知識"
    );

    expect(result).toContain("補足ナレッジ");
    expect(result).toContain("補足知識");
  });

  it("knowledgeSource を省略するとセクションごと出ない", () => {
    const result = buildBillChatSystemHardPrompt("a", "b", "c", "d");

    expect(result).not.toContain("<knowledge_source>");
  });

  it("審議状況が埋め込まれ、無いときは不明になる", () => {
    const build = buildBillChatSystemHardPrompt;

    expect(build("a", "b", "c", "d", "", "可決")).toContain("審議状況: 可決");
    expect(build("a", "b", "c", "d")).toContain("審議状況: 不明");
  });

  it("サイト内のデータだけで答え、Web検索を案内しない", () => {
    const result = buildBillChatSystemHardPrompt("a", "b", "c", "d");

    expect(result).toContain("Web検索を使えません");
    expect(result).not.toContain("Web検索ツール");
  });

  it("公式サイトをMarkdownのリンクで案内させる", () => {
    expect(buildBillChatSystemHardPrompt("a", "b", "c", "d")).toContain(
      "[世田谷区議会の公式サイト](https://www.city.setagaya.lg.jp/gikai/index.html)"
    );
  });

  it("自分で計算した数字を書かせない", () => {
    expect(buildBillChatSystemHardPrompt("a", "b", "c", "d")).toContain(
      "自分で計算した数字"
    );
  });
});
