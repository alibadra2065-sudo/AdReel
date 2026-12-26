import { NextResponse } from "next/server";
import { analyzeSite, AnalyzeError } from "@/lib/server/analyzeSite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let url = "";
  try {
    const body = await req.json().catch(() => ({}));
    url = typeof body?.url === "string" ? body.url : "";
  } catch {
    url = "";
  }
  if (!url.trim()) {
    return NextResponse.json({ ok: false, error: "Colle d'abord l'URL de ton produit ou de ton SaaS." }, { status: 400 });
  }
  try {
    const analysis = await analyzeSite(url);
    return NextResponse.json({ ok: true, analysis });
  } catch (e) {
    if (e instanceof AnalyzeError) {
      return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    }
    return NextResponse.json(
      { ok: false, error: "Analyse impossible pour le moment. Décris ton produit et uploade tes images : AdReel utilisera ça à la place." },
      { status: 502 }
    );
  }
}
