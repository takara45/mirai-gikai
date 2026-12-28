import {
  anchors,
  cleanHtml,
  fetchOfficialHtml,
  formatSessionName,
} from "./official-source";

const SCHEDULE_INDEX =
  "https://www.city.setagaya.lg.jp/gikai/katsudou/12020.html";

export type OfficialSession = {
  /** 例: 令和9年第1回定例会 */
  name: string;
  /** 例: setagaya-r9-1-regular */
  slug: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
};

/** 「会議の日程」ページから、年度ごとの日程表ページのURLを取り出す */
export function parseScheduleIndex(html: string): string[] {
  return [
    ...new Set(
      anchors(html)
        .filter((link) => /会議の日程\s*[（(]\s*令和/.test(link.text))
        .map((link) => link.url)
    ),
  ];
}

function isoDate(reiwaYear: number, month: number, day: number): string {
  const year = 2018 + reiwaYear;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * 年度の日程表から会期を取り出す。
 * 表の見出し（例:「令和8年5月」「6月」）で年を追い、
 * 「【第4回定例会初日】」「【第4回定例会最終日】」で会期の始まりと終わりを決める。
 * 1日だけの臨時会（「【第2回臨時会】」）は始まりと終わりを同じ日にする。
 * 始まりか終わりの片方しか載っていない会期は、日程が固まるまで返さない。
 */
export function parseSchedulePage(html: string): OfficialSession[] {
  // slug をキーに、見つけた初日と最終日を集める
  const found = new Map<
    string,
    Pick<OfficialSession, "name" | "slug"> & { start?: string; end?: string }
  >();
  let reiwaYear: number | null = null;
  let lastMonth = 0;

  const tables = html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi);
  for (const [, table] of tables) {
    const caption = cleanHtml(
      table.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? ""
    );
    const withYear = caption.match(/令和\s*(\d+)\s*年\s*(\d+)\s*月/);
    const monthOnly = caption.match(/^(\d+)\s*月/);
    if (withYear) {
      reiwaYear = Number(withYear[1]);
      lastMonth = Number(withYear[2]);
    } else if (monthOnly && reiwaYear !== null) {
      const month = Number(monthOnly[1]);
      // 年の表記がないまま月が戻ったら、年が変わったとみなす
      if (month < lastMonth) reiwaYear++;
      lastMonth = month;
    }
    if (reiwaYear === null) continue;

    for (const [, row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(
        (m) => cleanHtml(m[1])
      );
      const day = cells[0]?.match(/^(\d+)\s*月\s*(\d+)\s*日/);
      if (!day) continue;
      const date = isoDate(reiwaYear, Number(day[1]), Number(day[2]));
      const text = cells.slice(1).join(" ");
      for (const mark of text.matchAll(
        /【\s*第\s*(\d+)\s*回\s*(定例会|臨時会)\s*(初日|最終日)?\s*】/g
      )) {
        const meeting = Number(mark[1]);
        const type = mark[2] as "定例会" | "臨時会";
        const slug = `setagaya-r${reiwaYear}-${meeting}-${type === "定例会" ? "regular" : "special"}`;
        const entry = found.get(slug) ?? {
          name: formatSessionName(reiwaYear, meeting, type),
          slug,
        };
        if (mark[3] !== "最終日") entry.start ??= date;
        if (mark[3] !== "初日") entry.end = date;
        found.set(slug, entry);
      }
    }
  }

  return [...found.values()].flatMap(({ name, slug, start, end }) =>
    start && end && start <= end
      ? [{ name, slug, startDate: start, endDate: end }]
      : []
  );
}

/**
 * まだ登録されていない会期を新しく足すかどうか。
 * 今日以降に終わる会期（開催中・これから）と、登録済みのいちばん新しい会期より
 * 後に開かれた会期（直近に終わった臨時会など）を足す。
 * それより古い会期は、議案のない会期ページを増やさないよう足さない。
 */
export function shouldAddSession(
  session: Pick<OfficialSession, "startDate" | "endDate">,
  today: string,
  latestRegisteredEnd: string | null
): boolean {
  if (session.endDate >= today) return true;
  return (
    latestRegisteredEnd !== null && session.startDate > latestRegisteredEnd
  );
}

/** 区議会の公式日程から、日程が確定した会期を集める */
export async function fetchOfficialSessions(): Promise<OfficialSession[]> {
  const indexHtml = await fetchOfficialHtml(SCHEDULE_INDEX);
  const pages = parseScheduleIndex(indexHtml);
  if (pages.length === 0)
    throw new Error("会議の日程ページを見つけられませんでした");
  const sessions = (
    await Promise.all(
      pages.map(async (url) => parseSchedulePage(await fetchOfficialHtml(url)))
    )
  ).flat();
  const bySlug = new Map(sessions.map((s) => [s.slug, s]));
  return [...bySlug.values()].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
}
