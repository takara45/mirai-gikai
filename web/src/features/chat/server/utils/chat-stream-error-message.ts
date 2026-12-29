const DEFAULT_MESSAGE =
  "エラーが発生しました。しばらく待ってから再度お試しください。";

/**
 * エラーから HTTP ステータスを取り出す。
 * AI SDK は再試行に失敗すると元のエラーを lastError に包むため、その中も見る。
 */
function findStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;

  const { statusCode, lastError } = error as {
    statusCode?: unknown;
    lastError?: unknown;
  };
  return typeof statusCode === "number"
    ? statusCode
    : findStatusCode(lastError);
}

/**
 * 応答の生成中に起きたエラーを、画面に出す日本語に変換する。
 * 内部の情報が漏れないよう、元のエラー文は含めない。
 */
export function chatStreamErrorMessage(error: unknown): string {
  switch (findStatusCode(error)) {
    case 402:
      return "AIの無料利用枠の上限に達しました。時間をおいて再度お試しください。";
    case 429:
      return "AIへの質問が混み合っています。少し待ってから再度お試しください。";
    default:
      return DEFAULT_MESSAGE;
  }
}
