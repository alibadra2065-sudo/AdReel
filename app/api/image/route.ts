import { NextResponse } from "next/server";
import { normalizeUrl, AnalyzeError } from "@/lib/server/analyzeSite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Same-origin image proxy.
 * Lets the browser load website images for the MP4 canvas export
 * (cross-origin images without CORS headers would taint the canvas)
 * without leaking the user's address or hotlink protection in the way.
 * Only public http(s) image URLs are proxied (private hosts are rejected
 * by normalizeUrl), content-type is checked and size is capped.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("url") || "";
  if (!raw) return NextResponse.json({ error: "Paramètre url manquant." }, { status: 400 });

  let target: URL;
  try {
    target = normalizeUrl(raw);
  } catch (e) {
    const status = e instanceof AnalyzeError ? e.status : 400;
    return NextResponse.json({ error: e instanceof Error ? e.message : "URL invalide." }, { status });
  }

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(target.href, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.6",
      },
    });
    clearTimeout(timeout);
    if (!res.ok) return NextResponse.json({ error: `Image distante : HTTP ${res.status}.` }, { status: 502 });

    const ct = res.headers.get("content-type") || "";
    if (!/^image\//i.test(ct)) {
      return NextResponse.json({ error: "Ce lien ne pointe pas vers une image." }, { status: 415 });
    }
    const len = parseInt(res.headers.get("content-length") || "", 10);
    if (Number.isFinite(len) && len > MAX_BYTES) {
      return NextResponse.json({ error: "Image trop lourde (8 Mo max)." }, { status: 413 });
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Image trop lourde (8 Mo max)." }, { status: 413 });
    }
    return new Response(buf, {
      status: 200,
      headers: {
        "content-type": ct,
        "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
        "access-control-allow-origin": "*",
      },
    });
  } catch {
    clearTimeout(timeout);
    return NextResponse.json({ error: "Image inaccessible pour le moment." }, { status: 502 });
  }
}
