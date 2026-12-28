import { describe, expect, it } from "vitest";
import {
  parseProposalIndex,
  parseProposalPage,
  parseResultsPage,
} from "./official-source";

describe("世田谷区の公式議案取り込み", () => {
  it("会期一覧から公式ページだけを選ぶ", () => {
    const html =
      '<a href="/02252/37177.html">令和8年第4回定例会議案一覧</a>' +
      '<a href="https://evil.example/">令和9年第1回定例会議案一覧</a>';
    expect(parseProposalIndex(html)).toEqual([
      {
        year: 8,
        meeting: 4,
        meetingType: "定例会",
        session: "令和8年第4回定例会",
        url: "https://www.city.setagaya.lg.jp/02252/37177.html",
      },
    ]);
  });

  it("会期は回数ではなく、公式ページの新しい順に並べる", () => {
    // 第4回定例会（11〜12月）のあとに第3回臨時会（12月22日）が開かれた
    const html =
      '<a href="/02252/31437.html">令和8年第1回定例会議案一覧</a>' +
      '<a href="/02252/37177.html">令和8年第4回定例会議案一覧</a>' +
      '<a href="/02252/37772.html">令和8年第3回臨時会議案一覧</a>' +
      '<a href="/02252/30416.html">令和7年第3回臨時会議案一覧</a>' +
      '<a href="/02252/33024.html">令和8年第1回臨時会議案一覧</a>';
    expect(parseProposalIndex(html).map((s) => s.session)).toEqual([
      "令和8年第3回臨時会",
      "令和8年第4回定例会",
      "令和8年第1回臨時会",
      "令和8年第1回定例会",
      "令和7年第3回臨時会",
    ]);
  });

  it("議案PDFを番号・件名・URLとして取り出し、別冊は重複登録しない", () => {
    const html =
      '<li>議案第94号<a href="/documents/37177/94.pdf">補正予算（PDF：922KB）</a>' +
      '<a href="/documents/37177/94-2.pdf">（別冊）（PDF：368KB）</a></li>' +
      '<li>議案第95号<a href="/documents/37177/95.pdf">手数料条例の改正（PDF：66KB）</a></li>';
    expect(parseProposalPage(html)).toEqual([
      {
        number: "議案第94号",
        title: "補正予算",
        documentUrl: "https://www.city.setagaya.lg.jp/documents/37177/94.pdf",
      },
      {
        number: "議案第95号",
        title: "手数料条例の改正",
        documentUrl: "https://www.city.setagaya.lg.jp/documents/37177/95.pdf",
      },
    ]);
  });

  it("議決結果は請願の表と混ぜず、議員提出議案も取得する", () => {
    const html =
      "<h2>議案</h2><table><caption>議案一覧</caption><tr><th>議案番号</th><th>件名</th><th>付託先</th><th>議決日</th><th>結果</th></tr>" +
      "<tr><td>議案第94号</td><td>補正予算</td><td>委員会</td><td>12月4日</td><td>可決</td></tr>" +
      "<tr><td>議員提出議案第8号</td><td>意見書</td><td>付託省略</td><td>12月4日</td><td>否決</td></tr></table>" +
      "<h2>請願</h2><table><tr><td>議案第999号</td><td>偽の議案</td><td></td><td></td><td></td></tr></table>";
    expect(parseResultsPage(html)).toEqual([
      {
        number: "議案第94号",
        title: "補正予算",
        decidedAt: "12月4日",
        result: "可決",
      },
      {
        number: "議員提出議案第8号",
        title: "意見書",
        decidedAt: "12月4日",
        result: "否決",
      },
    ]);
  });

  it("過去会期の賛否一覧表も読み取る", () => {
    const html =
      "<table><caption>議案賛否一覧表</caption>" +
      "<tr><th>委員会</th><th>議案番号</th><th>件名</th><th>賛否</th><th>審議結果</th></tr>" +
      "<tr><td>企画総務</td><td><p>議案</p><p>第59号</p></td><td>補正予算</td><td>賛成多数</td><td>可決</td></tr></table>";
    expect(parseResultsPage(html)).toEqual([
      {
        number: "議案第59号",
        title: "補正予算",
        decidedAt: null,
        result: "可決",
      },
    ]);
  });
});
