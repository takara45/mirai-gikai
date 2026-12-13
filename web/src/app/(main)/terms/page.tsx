import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";

export const metadata: Metadata = {
  title: "利用案内 | 世田谷議会まるわかり",
  description: "世田谷議会まるわかりの利用案内",
};

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="利用案内"
      enLabel="About Use"
      description="区議会の公開情報を確認するための案内です。"
      className="pt-24 md:pt-12"
    >
      <Container className="space-y-8 pb-12">
        <LegalParagraph>最終更新日：2026年12月13日</LegalParagraph>
        <section className="space-y-3">
          <LegalSectionTitle>情報の位置づけ</LegalSectionTitle>
          <LegalParagraph>
            本サイトは世田谷区議会の公式サイトでも、政党チームみらいの運営するサイトでもありません。議案の要約やAIによる説明には誤りが含まれる可能性があります。審議結果などの判断には、各議案にリンクした区議会の公式資料をご確認ください。
          </LegalParagraph>
        </section>
        <section className="space-y-3">
          <LegalSectionTitle>利用時のお願い</LegalSectionTitle>
          <LegalParagraph>
            チャットや意見入力に、本人や第三者の氏名、住所、電話番号、口座情報などの個人情報を入力しないでください。他人の権利を侵害する投稿や、サービスの動作を妨げる行為はお控えください。
          </LegalParagraph>
        </section>
        <section className="space-y-3">
          <LegalSectionTitle>ソースコード</LegalSectionTitle>
          <LegalParagraph>
            本サイトは本家「みらい議会」のオープンソース版から派生しています。ソースコードとライセンスは
            <a
              href="https://github.com/takara45/mirai-gikai"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-primary-accent"
            >
              Forkのリポジトリ
            </a>
            で確認できます。
          </LegalParagraph>
        </section>
        <LegalParagraph>
          お問い合わせ：
          <a
            href="mailto:polinews3min@gmail.com"
            className="underline text-primary-accent"
          >
            polinews3min@gmail.com
          </a>
        </LegalParagraph>
      </Container>
    </LegalPageLayout>
  );
}
