import { LinkButton } from "@/components/top/link-button";
import { EXTERNAL_LINKS } from "@/config/external-links";

/**
 * デスクトップメニュー: アクションボタン（サイドバー内）
 */
export function DesktopMenuActionButtons() {
  return (
    <div className="flex flex-col gap-3">
      <LinkButton
        href="https://www.city.setagaya.lg.jp/gikai/index.html"
        icon={{
          src: "/icons/note-icon.png",
          alt: "note",
          width: 20,
          height: 20,
        }}
      >
        世田谷区議会
      </LinkButton>

      <LinkButton
        href={EXTERNAL_LINKS.GITHUB_REPO}
        icon={{
          src: "/icons/heart-icon.svg",
          alt: "ソースコード",
          width: 20,
          height: 20,
        }}
      >
        ソースコードを見る
      </LinkButton>
    </div>
  );
}
