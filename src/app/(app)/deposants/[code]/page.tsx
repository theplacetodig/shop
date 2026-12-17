import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { eur, sum } from "@/lib/format";
import { quarterOf } from "@/lib/mapping";

export default async function Fiche({ params }: PageProps<"/deposants/[code]">) {
  const { code } = await params;
  const { supabase } = await requireAdmin();
  const { data: dep } = await supabase.from("depositors").select("*").eq("code", code.toUpperCase()).maybeSingle();
  if (!dep) notFound();

  const [{ data: stock }, { data: sales }] = await Promise.all([
    supabase.from("items").select("id, artist, title, price, status").eq("depositor_id", dep.id).neq("status", "sold").order("artist"),
    supabase.from("sales").select("id, sold_at, channel, price, fees, commission, depositor_share, payout_id, items(artist, title)")
      .eq("depositor_id", dep.id).order("sold_at", { ascending: false }),
  ]);
  const unpaid = (sales ?? []).filter((s) => !s.payout_id);
  const q = quarterOf(new Date());

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-xl font-semibold">{dep.code} · {dep.name}</h1>
        <p className="text-sm text-neutral-500">{stock?.length ?? 0} disques en stock · {sales?.length ?? 0} vendus</p>
        <p className="mt-2 text-lg">À reverser : <strong>{eur(sum(unpaid, (s) => s.depositor_share))}</strong></p>
        <Link className="text-sm underline" href={`/decompte/${dep.code}?debut=${q.start}&fin=${q.end}`}>
          Télécharger le décompte {q.label} (Excel)
        </Link>
      </header>

      <section>
        <h2 className="mb-2 font-semibold">Ventes</h2>
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left">
            <th>Date</th><th>Disque</th><th>Canal</th><th className="text-right">Prix</th><th className="text-right">Frais</th>
            <th className="text-right">Commission</th><th className="text-right">Part déposant</th><th>Versé</th>
          </tr></thead>
          <tbody>
            {(sales ?? []).map((s) => {
              const it = s.items as unknown as { artist: string; title: string } | null;
              return (
                <tr key={s.id} className="border-b">
                  <td className="py-1">{new Date(s.sold_at).toLocaleDateString("fr-FR")}</td>
                  <td>{it ? `${it.artist} · ${it.title}` : "?"}</td>
                  <td>{s.channel === "discogs" ? "Discogs" : "Direct"}</td>
                  <td className="text-right">{eur(s.price)}</td>
                  <td className="text-right">{eur(s.fees)}</td>
                  <td className="text-right">{eur(s.commission)}</td>
                  <td className="text-right">{eur(s.depositor_share)}</td>
                  <td>{s.payout_id ? "oui" : "non"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">En stock</h2>
        <ul className="text-sm">
          {(stock ?? []).map((i) => <li key={i.id}>{i.artist} · {i.title} · {eur(i.price)}</li>)}
        </ul>
      </section>
    </div>
  );
}
