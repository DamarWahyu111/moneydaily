import { readUserId } from "@/lib/session";
import type { AppState } from "@/lib/types";
import { createRealtime, rawSql } from "@neon/realtime/server";
import { NextResponse } from "next/server";

function dbNameFromUrl(url: string) {
  try {
    const pathname = new URL(url).pathname.replace(/^\/+/, "");
    return pathname || "neondb";
  } catch {
    return "neondb";
  }
}

export async function GET() {
  const userId = await readUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = process.env.NEON_REALTIME_URL;
  const secret = process.env.NEON_REALTIME_SECRET;
  const dbUrl = process.env.DATABASE_URL;
  if (!url || !secret || !dbUrl) {
    return NextResponse.json({ enabled: false });
  }

  const realtime = createRealtime({
    secret,
    db: dbNameFromUrl(dbUrl),
  });

  const query = rawSql<{ state: AppState }>(
    "SELECT state FROM kas_users WHERE id = $1",
    [userId],
  );
  const sealedQuery = await realtime.seal({ query });

  return NextResponse.json({
    enabled: true,
    url,
    sealedQuery,
  });
}
