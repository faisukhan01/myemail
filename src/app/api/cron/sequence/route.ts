import { runSequenceEngine } from "@/lib/sequence";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Hourly automation endpoint hit by Vercel Cron (vercel.json).
 * Protected with "Authorization: Bearer <CRON_SECRET>".
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ ok: false, error: "CRON_SECRET is not configured" }, { status: 500 });
  }

  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runSequenceEngine();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("[cron/sequence] engine failed:", error);
    return Response.json({ ok: false, error: "Sequence engine failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
