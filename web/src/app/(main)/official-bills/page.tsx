import { Container } from "@/components/layouts/container";
import {
  fetchOfficialBills,
  type OfficialBill,
} from "@/features/setagaya-official/server/official-source";

export const metadata = {
  title: "世田谷区議会の公式議案一覧 | 世田谷議会まるわかり",
  description:
    "世田谷区と区議会の公開資料から取得した議案の件名・原資料・審議結果を一覧できます。",
};

export default async function OfficialBillsPage() {
  let bills: OfficialBill[];
  try {
    bills = await fetchOfficialBills(3);
  } catch (error) {
    console.error("Failed to load official Setagaya bills", error);
    bills = [];
  }
  const sessions = [...new Set(bills.map((bill) => bill.session))];
  return (
    <Container>
      <main className="mx-auto max-w-4xl py-10 md:py-16">
        <p className="text-sm font-semibold text-orange-700">
          世田谷区・区議会の公開資料
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">公式議案一覧</h1>
        <p className="mt-4 text-sm leading-7 text-gray-600">
          区が公表した議案の件名と原資料を掲載しています。議決結果は区議会の発表に合わせて更新します。
          ここには独自の解説や賛否は含めていません。
        </p>
        {bills.length === 0 ? (
          <p className="mt-10 rounded-lg border p-6 text-gray-600">
            現在、公式資料を取得できません。
            <a
              className="text-orange-700 underline"
              href="https://www.city.setagaya.lg.jp/02252/5631.html"
            >
              世田谷区の議案一覧
            </a>
            をご覧ください。
          </p>
        ) : (
          sessions.map((session) => (
            <section className="mt-12" key={session}>
              <h2 className="border-b pb-3 text-xl font-bold">{session}</h2>
              <ul className="divide-y">
                {bills
                  .filter((bill) => bill.session === session)
                  .map((bill) => (
                    <li className="py-4" key={bill.key}>
                      <p className="text-sm font-semibold text-orange-700">
                        {bill.number}
                      </p>
                      <h3 className="mt-1 font-semibold leading-7">
                        {bill.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
                        <span>
                          議決結果：{bill.result ?? "未確認"}
                          {bill.decidedAt ? `（${bill.decidedAt}）` : ""}
                        </span>
                        <a
                          className="text-orange-700 underline"
                          href={bill.documentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {bill.documentUrl.endsWith(".pdf")
                            ? "議案本文（区公式PDF）"
                            : "区議会の公式記録"}
                        </a>
                        {bill.resultUrl &&
                          bill.resultUrl !== bill.documentUrl && (
                            <a
                              className="text-orange-700 underline"
                              href={bill.resultUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              議決結果
                            </a>
                          )}
                      </div>
                    </li>
                  ))}
              </ul>
            </section>
          ))
        )}
        <p className="mt-12 text-xs leading-6 text-gray-500">
          出典：
          <a
            className="underline"
            href="https://www.city.setagaya.lg.jp/02252/5631.html"
          >
            世田谷区「議案・委員会資料」
          </a>
          、
          <a
            className="underline"
            href="https://www.city.setagaya.lg.jp/gikai/index.html"
          >
            世田谷区議会
          </a>
          。 公式ページの更新から、この一覧への反映には最大約6時間かかります。
        </p>
      </main>
    </Container>
  );
}
