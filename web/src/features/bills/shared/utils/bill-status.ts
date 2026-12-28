import type { BillStatusEnum } from "../types";

/** カード用の簡略化されたステータスラベルを取得 */
export function getCardStatusLabel(status: BillStatusEnum): string {
  switch (status) {
    case "introduced":
    case "in_originating_house":
    case "in_receiving_house":
      return "区議会で審議中";
    case "enacted":
      return "可決";
    case "rejected":
      return "否決";
    default:
      return "議案提出前";
  }
}

/**
 * カードの日付の横に添える言葉を取得（例: 2026.12.4 可決）。
 * 議決が済んだものは結果、それ以外は提出日として読ませる。
 */
export function getDateLineStatusLabel(status: BillStatusEnum): string {
  switch (status) {
    case "enacted":
      return "可決";
    case "rejected":
      return "否決";
    default:
      return "提出";
  }
}

/** ステータスに対応するBadgeのvariantを取得 */
export function getStatusVariant(
  status: BillStatusEnum
): "light" | "default" | "dark" | "muted" {
  switch (status) {
    case "introduced":
    case "in_originating_house":
    case "in_receiving_house":
      return "light";
    case "enacted":
      return "default";
    case "rejected":
      return "dark";
    default:
      return "muted";
  }
}
