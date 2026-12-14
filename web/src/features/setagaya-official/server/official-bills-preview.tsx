import Link from "next/link";
import { fetchOfficialBills, type OfficialBill } from "./official-source";

export async function OfficialBillsPreview() {
  let bills: OfficialBill[];
  try {
    bills = await fetchOfficialBills(1);
  } catch (error) {
    console.error("Failed to load official Setagaya bill preview", error);
    return null;
  }
  return (
    <section
      className="rounded-xl border border-orange-200 bg-orange-50/40 p-5 md:p-7"
      aria-labelledby="official-bills-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-orange-700">
            世田谷区・区議会の公開資料から自動更新
          </p>
          <h2 className="mt-1 text-xl font-bold" id="official-bills-heading">
            最新の公式議案
          </h2>
        </div>
        <Link
          className="text-sm font-semibold text-orange-700 underline"
          href="/official-bills"
        >
          すべて見る
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-orange-100">
        {bills.slice(0, 5).map((bill) => (
          <li className="py-3" key={bill.key}>
            <a
              className="font-medium hover:underline"
              href={bill.documentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="mr-2 text-sm text-orange-700">
                {bill.number}
              </span>
              {bill.title}
            </a>
            <p className="mt-1 text-xs text-gray-600">
              {bill.session} · 議決結果：{bill.result ?? "未確認"}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        公式資料の件名・結果です。独自の解説は確認後に公開します。
      </p>
    </section>
  );
}
