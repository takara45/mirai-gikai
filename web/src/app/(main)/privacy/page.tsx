import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";

export const metadata: Metadata = {
  title: "プライバシーポリシー | 世田谷議会まるわかり",
  description: "世田谷議会まるわかりでの情報の取扱い",
};

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      className="bg-transparent pt-24 md:pt-12"
      title="プライバシーポリシー"
      enLabel="Privacy Policy"
      description="本サイトで扱う情報についてご説明します。"
    >
      <Container className="space-y-8 pb-12">
        <LegalParagraph>最終更新日：2026年12月13日</LegalParagraph>
        <section className="space-y-3">
          <LegalSectionTitle>運営と対象</LegalSectionTitle>
          <LegalParagraph>
            「世田谷議会まるわかり」は、世田谷区議会の公式サイトでも、政党チームみらいの運営するサイトでもありません。本ポリシーは本サイトで取得する情報に適用します。
          </LegalParagraph>
        </section>
        <section className="space-y-3">
          <LegalSectionTitle>取得する情報</LegalSectionTitle>
          <LegalParagraph>
            サイトへのアクセスに伴う通信・端末に関するログ、Cookieなどの技術情報を取得することがあります。チャットや意見入力機能を利用した場合は、入力内容と機能の利用に必要な情報を取得します。氏名や連絡先などを入力する必要がない場合は、入力しないでください。
          </LegalParagraph>
        </section>
        <section className="space-y-3">
          <LegalSectionTitle>利用目的と外部サービス</LegalSectionTitle>
          <LegalParagraph>
            取得した情報は、サイトの提供、不正利用の防止、障害対応、機能改善のために利用します。ホスティング、データベース、アクセス解析、AI機能などの提供に必要な範囲で、外部サービスに情報が送信される場合があります。公開への同意が必要な機能では、画面で示した選択に従います。
          </LegalParagraph>
        </section>
        <section className="space-y-3">
          <LegalSectionTitle>確認・削除のご相談</LegalSectionTitle>
          <LegalParagraph>
            入力内容や個人情報の確認・削除に関するご相談は、
            <a
              href="mailto:polinews3min@gmail.com"
              className="underline text-primary-accent"
            >
              polinews3min@gmail.com
            </a>
            へご連絡ください。本人確認が必要な場合があります。
          </LegalParagraph>
        </section>
      </Container>
    </LegalPageLayout>
  );
}
