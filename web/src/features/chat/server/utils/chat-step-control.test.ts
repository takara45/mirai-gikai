import { describe, expect, it } from "vitest";
import { chatStepToolSettings, hasTextInLastStep } from "./chat-step-control";

describe("hasTextInLastStep", () => {
  it("ステップが無い場合は false を返す", () => {
    expect(hasTextInLastStep({ steps: [] })).toBe(false);
  });

  it("直前のステップがツール呼び出しのみの場合は false を返す", () => {
    expect(
      hasTextInLastStep({
        steps: [{ text: "", toolCalls: [{ toolName: "suggest_interview" }] }],
      })
    ).toBe(false);
  });

  it("直前のステップのテキストが空白のみの場合は false を返す", () => {
    expect(hasTextInLastStep({ steps: [{ text: " \n", toolCalls: [] }] })).toBe(
      false
    );
  });

  it("直前のステップにテキストがある場合は true を返す", () => {
    expect(
      hasTextInLastStep({
        steps: [
          {
            text: "ぜひインタビューにご協力ください。",
            toolCalls: [{ toolName: "suggest_interview" }],
          },
        ],
      })
    ).toBe(true);
  });
});

describe("chatStepToolSettings", () => {
  it("suggest_interview 未呼び出しなら制限しない", () => {
    expect(chatStepToolSettings([])).toEqual({});
    expect(chatStepToolSettings([{ text: "回答", toolCalls: [] }])).toEqual({});
  });

  it("suggest_interview 呼び出し済みならツールを使わせない", () => {
    expect(
      chatStepToolSettings([
        { text: "", toolCalls: [{ toolName: "suggest_interview" }] },
      ])
    ).toEqual({ toolChoice: "none" });
  });
});
