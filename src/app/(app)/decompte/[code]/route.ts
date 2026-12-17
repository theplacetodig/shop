import { requireAdmin } from "@/lib/auth";
import { toExcelCsv } from "@/lib/csv";
import { sum } from "@/lib/format";

export async function GET(request: Request, ctx: RouteContext<"/decompte/[code]">) {
  const { code } = await ctx.params;
  const url = new URL(request.url);
  const debut = url.searchParams.get("debut") ?? "1970-01-01";
  const fin = url.searchParams.get("fin") ?? "2999-12-31";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(debut) || !/^\d{4}-\d{2}-\d{2}$/.test(fin)) {
    return new Response("Dates invalides", { status: 400 });
  }
  const { supabase } = await requireAdmin();
  const { data: dep } = await supabase.from("depositors").select("id, code, name").eq("code", code.toUpperCase()).maybeSingle();
  if (!dep) return new Response("Déposant inconnu", { status: 404 });

  const { data: sales } = await supabase
    .from("sales").select("sold_at, channel, price, fees, commission, depositor_share, items(artist, title, catno)")
    .eq("depositor_id", dep.id).gte("sold_at", debut).lte("sold_at", `${fin}T23:59:59`).order("sold_at");

  const rows = (sales ?? []).map((s) => {
    const it = s.items as unknown as { artist: string; title: string; catno: string } | null;
    return [
      new Date(s.sold_at).toLocaleDateString("fr-FR"),
      it ? `${it.artist} - ${it.title}` : "",
      it?.catno ?? "",
      s.channel === "discogs" ? "Discogs" : "Vente directe",
      Number(s.price), Number(s.fees), Number(s.commission), Number(s.depositor_share),
    ];
  });
  const list = sales ?? [];
  rows.push(["", "TOTAL", "", "",
    sum(list, (s) => s.price), sum(list, (s) => s.fees), sum(list, (s) => s.commission), sum(list, (s) => s.depositor_share)]);

  const csv = toExcelCsv(
    ["Date", "Disque", "Réf.", "Canal", "Prix TTC", "Frais Discogs+PayPal (14,5 %)", "Commission TPTD", "Part déposant"],
    rows,
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="decompte-${dep.code}-${debut}-${fin}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
