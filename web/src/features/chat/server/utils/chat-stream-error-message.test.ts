import { describe, expect, it } from "vitest";
import { chatStreamErrorMessage } from "./chat-stream-error-message";

describe("chatStreamErrorMessage", () => {
  it("402 は無料枠の上限として案内する", () => {
    expect(chatStreamErrorMessage({ statusCode: 402 })).toContain(
      "無料利用枠の上限"
    );
  });

  it("429 は混雑として案内する", () => {
    expect(chatStreamErrorMessage({ statusCode: 429 })).toContain(
      "混み合っています"
    );
  });

  it("再試行エラーに包まれたステータスも読み取る", () => {
    expect(
      chatStreamErrorMessage({ lastError: { statusCode: 429 } })
    ).toContain("混み合っています");
  });

  it("その他のエラーでは元のエラー文を出さない", () => {
    const message = chatStreamErrorMessage(
      Object.assign(new Error("secret detail"), { statusCode: 403 })
    );
    expect(message).toContain("エラーが発生しました");
    expect(message).not.toContain("secret detail");
  });

  it.each([undefined, null, "error"])("%s でも既定の文を返す", (error) => {
    expect(chatStreamErrorMessage(error)).toContain("エラーが発生しました");
  });
});
