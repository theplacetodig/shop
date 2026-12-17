import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

const NAV = [
  ["/", "Tableau de bord"],
  ["/stock", "Stock"],
  ["/deposants", "Déposants"],
  ["/ventes/nouvelle", "Vente directe"],
] as const;

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl p-6">
      <nav className="mb-6 flex gap-4 border-b pb-3 text-sm">
        <strong className="mr-4">THE PLACE TO DIG</strong>
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="hover:underline">{label}</Link>
        ))}
      </nav>
      {children}
      <footer className="mt-12 border-t pt-3 text-xs text-neutral-500">
        Data provided by <a href="https://www.discogs.com" className="underline">Discogs</a>.
        Cet outil n&apos;est ni affilié, ni sponsorisé, ni approuvé par Discogs.
      </footer>
    </div>
  );
}
