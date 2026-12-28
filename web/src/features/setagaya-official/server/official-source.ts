const BASE = "https://www.city.setagaya.lg.jp";
const PROPOSAL_INDEX = `${BASE}/02252/5631.html`;
const COUNCIL_HOME = `${BASE}/gikai/index.html`;
const RESULTS_INDEX = `${BASE}/gikai/teirei/11604.html`;

export type OfficialBill = {
  key: string;
  session: string;
  year: number;
  meeting: number;
  meetingType: "定例会" | "臨時会";
  number: string;
  title: string;
  documentUrl: string;
  resultUrl: string | null;
  result: string | null;
  decidedAt: string | null;
};

type Session = Pick<
  OfficialBill,
  "year" | "meeting" | "meetingType" | "session"
> & {
  url: string;
};
type BillPart = Pick<OfficialBill, "number" | "title" | "documentUrl">;
type ResultPart = Pick<
  OfficialBill,
  "number" | "title" | "result" | "decidedAt"
>;

function decodeHtml(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) =>
      String.fromCodePoint(Number.parseInt(n, 16))
    )
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export function cleanHtml(text: string): string {
  return decodeHtml(text.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function officialUrl(href: string): string | null {
  try {
    const url = new URL(decodeHtml(href), BASE);
    return url.protocol === "https:" &&
      url.hostname === "www.city.setagaya.lg.jp"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function anchors(html: string): Array<{ url: string; text: string }> {
  return [
    ...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi),
  ]
    .map((match) => ({ url: officialUrl(match[1]), text: cleanHtml(match[2]) }))
    .filter((link): link is { url: string; text: string } => Boolean(link.url));
}

function sessionFromText(text: string): Omit<Session, "url"> | null {
  const match = text.match(
    /令和\s*(\d+)年\s*第\s*(\d+)回\s*(?:区議会)?\s*(定例会|臨時会)/
  );
  if (!match) return null;
  const year = Number(match[1]);
  const meeting = Number(match[2]);
  const meetingType = match[3] as Session["meetingType"];
  return {
    year,
    meeting,
    meetingType,
    session: formatSessionName(year, meeting, meetingType),
  };
}

/** 会期名の書き方（例: 令和8年第4回定例会）。会期の照合にも使うので一か所にまとめる。 */
export function formatSessionName(
  year: number,
  meeting: number,
  meetingType: "定例会" | "臨時会"
): string {
  return `令和${year}年第${meeting}回${meetingType}`;
}

export function parseProposalIndex(html: string): Session[] {
  const seen = new Set<string>();
  return anchors(html)
    .filter((link) => /議案一覧/.test(link.text))
    .flatMap((link) => {
      const session = sessionFromText(link.text);
      if (!session || seen.has(link.url)) return [];
      seen.add(link.url);
      return [{ ...session, url: link.url }];
    })
    .sort((a, b) => b.year - a.year || pageNumber(b.url) - pageNumber(a.url));
}

/**
 * 区のページ番号（例: /02252/37772.html の 37772）。作られた順に増える。
 * 定例会と臨時会は回数を別々に数えるため、回数ではなくこの番号で新しい順に並べる。
 */
function pageNumber(url: string): number {
  return Number(url.match(/\/(\d+)\.html(?:$|[?#])/)?.[1] ?? 0);
}

function billNumber(text: string): string | null {
  const match = text.match(/^(議員提出議案|議案)\s*第\s*(\d+)号/);
  return match ? `${match[1]}第${Number(match[2])}号` : null;
}

export function parseProposalPage(html: string): BillPart[] {
  const items = [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)];
  return items.flatMap(([, item]) => {
    const number = billNumber(cleanHtml(item));
    if (!number) return [];
    const pdf = anchors(item).find((link) => /\.pdf(?:$|[?#])/i.test(link.url));
    if (!pdf) return [];
    const title = pdf.text
      .replace(/\s*[（(]PDF\s*[:：][^）)]*[）)]\s*$/i, "")
      .trim();
    return title ? [{ number, title, documentUrl: pdf.url }] : [];
  });
}

export function parseResultsPage(html: string): ResultPart[] {
  const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)]
    .map((match) => match[1])
    .filter((table) => /<caption\b[^>]*>\s*議案/.test(table));
  return tables.flatMap((table) => {
    const hasDateColumn = /議決日/.test(
      table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/i)?.[0] ?? ""
    );
    return [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap(
      ([, row]) => {
        const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(
          (m) => cleanHtml(m[1])
        );
        const numberIndex = cells.findIndex(
          (cell) => billNumber(cell) !== null
        );
        if (numberIndex < 0 || cells.length < numberIndex + 3) return [];
        const number = billNumber(cells[numberIndex]);
        const title = cells[numberIndex + 1];
        if (!number || !title) return [];
        return [
          {
            number,
            title,
            decidedAt: hasDateColumn ? cells.at(-2) || null : null,
            result: cells.at(-1) || null,
          },
        ];
      }
    );
  });
}

function resultLink(html: string, session: Session): string | null {
  return (
    anchors(html).find((link) => {
      const found = sessionFromText(link.text);
      return (
        found &&
        found.year === session.year &&
        found.meeting === session.meeting &&
        found.meetingType === session.meetingType &&
        /審議案件及び審議結果等|の結果/.test(link.text)
      );
    })?.url ?? null
  );
}

export async function fetchOfficialHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    next: { revalidate: 6 * 60 * 60 },
    signal: AbortSignal.timeout(12_000),
    headers: {
      "user-agent": "SetagayaGikai/1.0 (+https://mirai-gikai-one.vercel.app/)",
    },
  });
  if (!response.ok)
    throw new Error(`Official source returned ${response.status}: ${url}`);
  return response.text();
}

/** Public metadata only. Explanations are entered separately after review. */
export async function fetchOfficialBills(
  maxSessions = 3
): Promise<OfficialBill[]> {
  const indexHtml = await fetchOfficialHtml(PROPOSAL_INDEX);
  const sessions = parseProposalIndex(indexHtml).slice(0, maxSessions);
  if (sessions.length === 0)
    throw new Error("議案一覧の会期を取得できませんでした");
  const [councilHtml, resultsIndexHtml] = await Promise.all([
    fetchOfficialHtml(COUNCIL_HOME).catch(() => ""),
    fetchOfficialHtml(RESULTS_INDEX).catch(() => ""),
  ]);
  const groups = await Promise.all(
    sessions.map(async (session) => {
      const proposalHtml = await fetchOfficialHtml(session.url);
      const proposals = parseProposalPage(proposalHtml);
      if (proposals.length === 0)
        throw new Error(`議案を取得できませんでした: ${session.url}`);
      let resultsUrl = resultLink(councilHtml + resultsIndexHtml, session);
      const resultsHtml = resultsUrl
        ? await fetchOfficialHtml(resultsUrl).catch(() => "")
        : "";
      let results = parseResultsPage(resultsHtml);
      if (results.length === 0) {
        const detailsUrl = anchors(resultsHtml).find(
          (link) => link.text === "賛否一覧"
        )?.url;
        if (detailsUrl) {
          const detailsHtml = await fetchOfficialHtml(detailsUrl).catch(
            () => ""
          );
          const details = parseResultsPage(detailsHtml);
          if (details.length > 0) {
            results = details;
            resultsUrl = detailsUrl;
          }
        }
      }
      const resultByNumber = new Map(
        results.map((result) => [result.number, result])
      );
      const proposalByNumber = new Map(
        proposals.map((proposal) => [proposal.number, proposal])
      );
      const allNumbers = new Set([
        ...proposalByNumber.keys(),
        ...resultByNumber.keys(),
      ]);
      return [...allNumbers]
        .map((number) => {
          const proposal = proposalByNumber.get(number);
          const result = resultByNumber.get(number);
          const kind = number.startsWith("議員提出") ? "member" : "bill";
          const digits = Number(number.match(/第(\d+)号/)?.[1] ?? 0);
          return {
            key: `setagaya-r${session.year}-${session.meeting}-${session.meetingType === "定例会" ? "regular" : "special"}-${kind}-${digits}`,
            session: session.session,
            year: session.year,
            meeting: session.meeting,
            meetingType: session.meetingType,
            number,
            title: proposal?.title ?? result?.title ?? "",
            documentUrl: proposal?.documentUrl ?? resultsUrl ?? session.url,
            resultUrl: result ? resultsUrl : null,
            result: result?.result ?? null,
            decidedAt: result?.decidedAt ?? null,
          } satisfies OfficialBill;
        })
        .sort((a, b) => {
          const kindA = a.number.startsWith("議員提出") ? 1 : 0;
          const kindB = b.number.startsWith("議員提出") ? 1 : 0;
          return (
            kindA - kindB ||
            Number(b.number.match(/第(\d+)号/)?.[1]) -
              Number(a.number.match(/第(\d+)号/)?.[1])
          );
        });
    })
  );
  return groups.flat();
}
