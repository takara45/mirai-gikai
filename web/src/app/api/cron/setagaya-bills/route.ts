import { type NextRequest, NextResponse } from "next/server";
import { syncSetagayaBills } from "@/features/setagaya-official/server/sync-bills";
import { syncSetagayaSessions } from "@/features/setagaya-official/server/sync-sessions";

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
  const ok = bills.status === "fulfilled" && sessions.status === "fulfilled";
  return NextResponse.json(
    {
      ok,
      bills: settledResult(bills, "Setagaya bill sync failed"),
      sessions: settledResult(sessions, "Setagaya session sync failed"),
    },
    { status: ok ? 200 : 500 }
  );
}

function settledResult<T>(result: PromiseSettledResult<T>, label: string) {
  if (result.status === "fulfilled") return result.value;
  console.error(label, result.reason);
  return { error: "failed" };
}
