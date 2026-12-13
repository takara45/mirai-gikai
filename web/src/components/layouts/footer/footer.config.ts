import { EXTERNAL_LINKS } from "@/config/external-links";
import { BILLS_FEED_PATH } from "@/features/bills/shared/utils/bill-rss-feed";
import { routes } from "@/lib/routes";

export type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type FooterPolicyLink = {
  label: string;
  href: string;
  external?: boolean;
  /**
   * ページではないファイル（RSS フィードなど）へのリンク。
   * next/link だとプリフェッチやクライアント遷移でページとして取りに行くので、通常の <a> で開く
   */
  file?: boolean;
};

export const primaryLinks: FooterLink[] = [
  {
    label: "TOP",
    href: routes.home(),
  },
  {
    label: "世田谷区議会",
    href: "https://www.city.setagaya.lg.jp/gikai/index.html",
    external: true,
  },
  {
    label: "本家みらい議会",
    href: "https://gikai.team-mir.ai/",
    external: true,
  },
  {
    label: "ソースコード",
    href: EXTERNAL_LINKS.GITHUB_REPO,
    external: true,
  },
];

export const policyLinks: FooterPolicyLink[] = [
  {
    label: "利用規約",
    href: routes.terms(),
  },
  {
    label: "プライバシーポリシー",
    href: routes.privacy(),
  },
  {
    label: "RSS",
    href: BILLS_FEED_PATH,
    file: true,
  },
];
