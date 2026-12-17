import { requireAdmin } from "@/lib/auth";
import { eur } from "@/lib/format";
import { recordDirectSale } from "./actions";

export default async function NouvelleVente({ searchParams }: PageProps<"/ventes/nouvelle">) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const { data: items } = await supabase
    .from("items").select("id, artist, title, price, depositors(code)")
    .in("status", ["listed", "in_stock", "draft"]).not("depositor_id", "is", null).order("artist").limit(2000);

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Vente directe (sur place, rdv, salon)</h1>
      {sp.ok && <p className="text-green-700">Vente enregistrée. Pense à retirer l&apos;annonce sur Discogs si elle est en ligne.</p>}
      <form action={recordDirectSale} className="space-y-3 text-sm">
        <label className="block">Disque
          <select name="item_id" required className="mt-1 w-full rounded border px-2 py-1">
            <option value="">Choisir…</option>
            {(items ?? []).map((i) => (
              <option key={i.id} value={i.id}>
                [{(i.depositors as unknown as { code: string } | null)?.code}] {i.artist} · {i.title} ({eur(i.price)})
              </option>
            ))}
          </select>
        </label>
        <label className="block">Prix encaissé (€ TTC)
          <input name="price" type="number" step="0.01" min="0" required className="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <label className="block">Date
          <input name="sold_at" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <label className="block">Note
          <input name="note" className="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <button className="rounded bg-black px-3 py-2 text-white">Enregistrer (commission 40 %, forfait 2,50 € sous 12 €)</button>
      </form>
    </div>
  );
}
