import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { eur, sum } from "@/lib/format";
import { quarterOf } from "@/lib/mapping";

export default async function Dashboard() {
  const { supabase } = await requireAdmin();
  const q = quarterOf(new Date());
  const [{ data: deps }, { data: unpaid }, { data: quarter }, { data: accounts }, { count: unassigned }] =
    await Promise.all([
      supabase.from("depositors").select("id, code, name, is_house").order("code"),
      supabase.from("sales").select("depositor_id, depositor_share").is("payout_id", null),
      supabase.from("sales").select("price, commission, channel").gte("sold_at", q.start).lte("sold_at", `${q.end}T23:59:59`),
      supabase.from("discogs_accounts").select("seller_id, username, last_synced_at").order("seller_id"),
      supabase.from("items").select("id", { count: "exact", head: true }).is("depositor_id", null).neq("status", "sold"),
    ]);

  const owed = (id: string) => sum((unpaid ?? []).filter((s) => s.depositor_id === id), (s) => s.depositor_share);

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-3 gap-4">
        <Stat label={`Ventes ${q.label}`} value={eur(sum(quarter ?? [], (s) => s.price))} />
        <Stat label={`Commissions ${q.label}`} value={eur(sum(quarter ?? [], (s) => s.commission))} />
        <Stat label="Disques sans déposant" value={String(unassigned ?? 0)} href="/stock?deposant=aucun" />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">À reverser aux déposants</h2>
        <table className="w-full text-sm">
          <tbody>
            {(deps ?? []).filter((d) => !d.is_house).map((d) => (
              <tr key={d.id} className="border-b">
                <td className="py-1"><Link className="underline" href={`/deposants/${d.code}`}>{d.code}</Link> {d.name}</td>
                <td className="text-right">{eur(owed(d.id))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Comptes Discogs</h2>
        <ul className="text-sm">
          {(accounts ?? []).map((a) => (
            <li key={a.seller_id}>
              {a.seller_id} {a.username ? `(${a.username})` : ""} :{" "}
              {a.last_synced_at ? `synchronisé le ${new Date(a.last_synced_at).toLocaleString("fr-FR")}` : "jamais synchronisé"}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <div className="rounded border bg-white p-4">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
