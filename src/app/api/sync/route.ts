import { NextResponse } from "next/server";
import { syncAll } from "@/lib/sync";

export const maxDuration = 300;

// Appelé par la tâche planifiée Vercel (en-tête Authorization: Bearer CRON_SECRET).
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "non autorisé" }, { status: 401 });
  }
  const reports = await syncAll();
  return NextResponse.json({ reports });
}
