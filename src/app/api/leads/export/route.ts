import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { leadsToCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const leads = await db.lead.findMany({ orderBy: { createdAt: "desc" } });
  const csv = leadsToCsv(leads);
  const filename = `leadpilot-leads-${new Date().toISOString().slice(0, 10)}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
