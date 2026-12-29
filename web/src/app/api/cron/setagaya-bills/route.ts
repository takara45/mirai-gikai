import { revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { syncAiArticles } from "@/features/setagaya-official/server/sync-ai-articles";
import { syncSetagayaBills } from "@/features/setagaya-official/server/sync-bills";
import { syncSetagayaSessions } from "@/features/setagaya-official/server/sync-sessions";
import { CACHE_TAGS } from "@/lib/cache-tags";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Cron secret is not configured" },
      { status: 503 }
    );
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // 議案と会期は別々に取り込み、片方の失敗でもう片方を止めない。
  const [bills, sessions] = await Promise.allSettled([
    syncSetagayaBills(),
    syncSetagayaSessions(),
  ]);
  // 記事は取り込んだ議案と会期に紐付けるので、両方が終わってから入れる。
  const [articles] = await Promise.allSettled([syncAiArticles()]);
  if (
    articles.status === "fulfilled" &&
    articles.value.created + articles.value.updated > 0
  )
    revalidateTag(CACHE_TAGS.BILLS);
  const ok = [bills, sessions, articles].every(
    (result) => result.status === "fulfilled"
  );
  return NextResponse.json(
    {
      ok,
      bills: settledResult(bills, "Setagaya bill sync failed"),
      sessions: settledResult(sessions, "Setagaya session sync failed"),
      articles: settledResult(articles, "AI article sync failed"),
    },
    { status: ok ? 200 : 500 }
  );
}

function settledResult<T>(result: PromiseSettledResult<T>, label: string) {
  if (result.status === "fulfilled") return result.value;
  console.error(label, result.reason);
  return { error: "failed" };
}
