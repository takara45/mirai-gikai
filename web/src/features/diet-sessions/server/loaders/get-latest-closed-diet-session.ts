import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { toDateString } from "@/lib/utils/date";
import type { DietSession } from "../../shared/types";
import { findLatestClosedDietSession } from "../repositories/diet-session-repository";

/**
 * 指定日より前に閉会した直近の会期を取得する。
 *
 * 閉会中のトップページで「第○回国会は終了しました」を出すために使う。
 * `getPreviousDietSession` はアクティブ会期を起点にするため、閉会中は null に
 * なるか、ひとつ前の会期を返してしまう。
 */
export async function getLatestClosedDietSession(
  date: Date
): Promise<DietSession | null> {
  return _getCachedLatestClosedDietSession(toDateString(date));
}

const _getCachedLatestClosedDietSession = unstable_cache(
  async (onDate: string): Promise<DietSession | null> =>
    findLatestClosedDietSession(onDate),
  ["latest-closed-diet-session"],
  { revalidate: 3600, tags: [CACHE_TAGS.DIET_SESSIONS] }
);
