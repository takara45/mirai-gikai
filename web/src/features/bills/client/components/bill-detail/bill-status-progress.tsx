import type { BillStatusEnum, HouseEnum } from "../../../shared/types";
import { getBillStatusLabel } from "../../../shared/types";

interface BillStatusProgressProps {
  status: BillStatusEnum;
  // DB互換のために受け取る。区議会に衆参の区別はないため画面には表示しない。
  originatingHouse: HouseEnum;
  statusNote?: string | null;
}

export function BillStatusProgress({
  status,
  statusNote,
}: BillStatusProgressProps) {
  return (
    <section aria-label="審議状況" className="rounded-lg border bg-white p-6">
      <h2 className="mb-3 text-[22px] font-bold">審議状況</h2>
      <p className="inline-block rounded-full bg-mirai-gradient px-4 py-2 font-bold">
        {getBillStatusLabel(status)}
      </p>
      {statusNote && (
        <p className="mt-4 text-sm leading-relaxed text-mirai-text-secondary">
          {statusNote}
        </p>
      )}
    </section>
  );
}
