import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { eur } from "@/lib/format";

export default async function Stock({ searchParams }: PageProps<"/stock">) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const dep = typeof sp.deposant === "string" ? sp.deposant : "";
  const statut = typeof sp.statut === "string" ? sp.statut : "dispo";

  const { data: deps } = await supabase.from("depositors").select("id, code").order("code");
  let query = supabase
    .from("items")
    .select("id, artist, title, catno, format, media_condition, sleeve_condition, price, status, location, account_seller_id, discogs_listing_id, depositors(code)")
    .order("artist")
    .limit(500);
  if (statut === "dispo") query = query.in("status", ["listed", "in_stock", "draft"]);
  if (statut === "vendu") query = query.eq("status", "sold");
  if (dep === "aucun") query = query.is("depositor_id", null);
  else if (dep) {
    const d = deps?.find((x) => x.code === dep);
    if (d) query = query.eq("depositor_id", d.id);
  }
  if (q) query = query.or(`artist.ilike.%${q.replace(/[%,()]/g, "")}%,title.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data: items } = await query;

  return (
    <div>
      <form className="mb-4 flex gap-2 text-sm">
        <input name="q" defaultValue={q} placeholder="Artiste ou titre" className="rounded border px-2 py-1" />
        <select name="deposant" defaultValue={dep} className="rounded border px-2 py-1">
          <option value="">Tous les déposants</option>
          <option value="aucun">Sans déposant</option>
          {(deps ?? []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
        </select>
        <select name="statut" defaultValue={statut} className="rounded border px-2 py-1">
          <option value="dispo">Disponibles</option>
          <option value="vendu">Vendus</option>
          <option value="tous">Tous</option>
        </select>
        <button className="rounded bg-black px-3 py-1 text-white">Filtrer</button>
      </form>
      <p className="mb-2 text-sm text-neutral-500">{items?.length ?? 0} disques</p>
      <table className="w-full text-sm">
        <thead><tr className="border-b text-left">
          <th>Artiste</th><th>Titre</th><th>Réf.</th><th>État</th><th>Déposant</th><th>Compte</th><th className="text-right">Prix</th>
        </tr></thead>
        <tbody>
          {(items ?? []).map((i) => (
            <tr key={i.id} className="border-b">
              <td className="py-1">{i.artist}</td>
              <td>{i.discogs_listing_id
                ? <a className="underline" href={`https://www.discogs.com/sell/item/${i.discogs_listing_id}`}>{i.title}</a>
                : i.title}</td>
              <td>{i.catno}</td>
              <td>{i.media_condition}{i.sleeve_condition ? ` / ${i.sleeve_condition}` : ""}</td>
              <td>{(i.depositors as unknown as { code: string } | null)?.code ?? <span className="text-red-600">?</span>}</td>
              <td>{i.account_seller_id}</td>
              <td className="text-right">{eur(i.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-xs text-neutral-500">
        Pour rattacher un disque à un déposant, mets son code (ex. LB) dans le champ privé « Location » de l&apos;annonce Discogs.
        Il sera pris en compte à la prochaine synchro. <Link href="/deposants" className="underline">Codes des déposants</Link>
      </p>
    </div>
  );
}
