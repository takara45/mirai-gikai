import { describe, expect, it } from "vitest";
import {
  parseScheduleIndex,
  parseSchedulePage,
  shouldAddSession,
} from "./official-schedule";

function table(caption: string, rows: Array<[string, string]>): string {
  return `<table><caption>${caption}</caption><tr><th>月日</th><th>曜日</th><th>会議</th></tr>${rows
    .map(
      ([day, text]) => `<tr><td>${day}</td><td>月曜日</td><td>${text}</td></tr>`
    )
    .join("")}</table>`;
}

describe("世田谷区議会の会議日程の取り込み", () => {
  it("日程ページから公式サイト内の年度別日程だけを選ぶ", () => {
    const html =
      '<a href="/02030/31203.html">会議の日程（令和8年5月～令和9年4月）</a>' +
      '<a href="https://evil.example/x.html">会議の日程（令和9年5月～令和10年4月）</a>' +
      '<a href="/02030/1.html">議会運営委員会</a>';
    expect(parseScheduleIndex(html)).toEqual([
      "https://www.city.setagaya.lg.jp/02030/31203.html",
    ]);
  });

  it("初日と最終日から定例会の会期を作る", () => {
    const html = table("令和8年11月", [
      ["11月24日", "議会運営委員会"],
      [
        "11月25日",
        '<a href="/x">議会運営委員会</a>、【第4回定例会初日】本会議（13時～）',
      ],
      ["12月4日", "【第4回定例会最終日】本会議（13時～）"],
    ]);
    expect(parseSchedulePage(html)).toEqual([
      {
        name: "令和8年第4回定例会",
        slug: "setagaya-r8-4-regular",
        startDate: "2026-11-25",
        endDate: "2026-12-04",
      },
    ]);
  });

  it("1日だけの臨時会は始まりと終わりを同じ日にする", () => {
    const html = table("令和8年7月", [
      ["7月6日", "議会運営委員会、【第2回臨時会】本会議（13時～）"],
    ]);
    expect(parseSchedulePage(html)).toEqual([
      {
        name: "令和8年第2回臨時会",
        slug: "setagaya-r8-2-special",
        startDate: "2026-07-06",
        endDate: "2026-07-06",
      },
    ]);
  });

  it("見出しに年がない月でも、年をまたいで正しい年にする", () => {
    const html =
      table("令和8年12月", [["12月1日", ""]]) +
      table("1月", [["1月1日", ""]]) +
      table("2月", [["2月17日", "【第1回定例会初日】本会議"]]) +
      table("3月", [["3月12日", "【第1回定例会最終日】本会議"]]);
    expect(parseSchedulePage(html)).toEqual([
      {
        name: "令和9年第1回定例会",
        slug: "setagaya-r9-1-regular",
        startDate: "2027-02-17",
        endDate: "2027-03-12",
      },
    ]);
  });

  it("初日しか載っていない会期は、日程が固まるまで返さない", () => {
    const html = table("令和9年2月", [
      ["2月17日", "【第1回定例会初日】本会議"],
    ]);
    expect(parseSchedulePage(html)).toEqual([]);
  });
});

describe("shouldAddSession", () => {
  const today = "2026-12-29";
  const latest = "2026-12-04"; // 登録済み: 令和8年第4回定例会

  it("登録済みの会期より後に終わった臨時会は足す", () => {
    expect(
      shouldAddSession(
        { startDate: "2026-12-22", endDate: "2026-12-22" },
        today,
        latest
      )
    ).toBe(true);
  });

  it("登録済みの会期より前の古い会期は足さない", () => {
    expect(
      shouldAddSession(
        { startDate: "2026-07-06", endDate: "2026-07-06" },
        today,
        latest
      )
    ).toBe(false);
  });

  it("開催中やこれからの会期は足す", () => {
    expect(
      shouldAddSession(
        { startDate: "2027-02-17", endDate: "2027-03-12" },
        today,
        latest
      )
    ).toBe(true);
  });

  it("会期が1件も登録されていなければ、過去の会期は足さない", () => {
    expect(
      shouldAddSession(
        { startDate: "2026-12-22", endDate: "2026-12-22" },
        today,
        null
      )
    ).toBe(false);
  });
});
