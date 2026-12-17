import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { addDepositor } from "./actions";

export default async function Deposants() {
  const { supabase } = await requireAdmin();
  const { data: deps } = await supabase.from("depositors").select("id, code, name, email, is_house").order("code");
  return (
    <div className="space-y-6">
      <table className="w-full text-sm">
        <thead><tr className="border-b text-left"><th>Code</th><th>Nom</th><th>E-mail</th><th></th></tr></thead>
        <tbody>
          {(deps ?? []).map((d) => (
            <tr key={d.id} className="border-b">
              <td className="py-1 font-mono">{d.code}</td>
              <td>{d.name}{d.is_house ? " (stock maison)" : ""}</td>
              <td>{d.email}</td>
              <td><Link className="underline" href={`/deposants/${d.code}`}>Fiche</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      <form action={addDepositor} className="flex gap-2 text-sm">
        <input name="code" required placeholder="Code (ex. LB)" className="w-28 rounded border px-2 py-1" />
        <input name="name" required placeholder="Nom" className="rounded border px-2 py-1" />
        <input name="email" type="email" placeholder="E-mail" className="rounded border px-2 py-1" />
        <label className="flex items-center gap-1"><input type="checkbox" name="is_house" /> stock maison</label>
        <button className="rounded bg-black px-3 py-1 text-white">Ajouter</button>
      </form>
    </div>
  );
}
