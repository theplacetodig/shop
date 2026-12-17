"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { computeSplit } from "@/lib/commission";

export async function recordDirectSale(formData: FormData) {
  const { supabase } = await requireAdmin();
  const itemId = String(formData.get("item_id") ?? "");
  const price = Number(String(formData.get("price") ?? "").replace(",", "."));
  const soldAt = String(formData.get("sold_at") || new Date().toISOString().slice(0, 10));

  const { data: item, error: e1 } = await supabase
    .from("items").select("id, depositor_id, status").eq("id", itemId).single();
  if (e1 || !item) throw new Error("Disque introuvable");
  if (item.status === "sold") throw new Error("Ce disque est déjà vendu");

  const s = computeSplit(price, "direct");
  const { error } = await supabase.from("sales").insert({
    item_id: item.id,
    depositor_id: item.depositor_id,
    channel: "direct",
    sold_at: soldAt,
    price: s.price,
    fees: s.fees,
    commission: s.commission,
    depositor_share: s.depositorShare,
    note: String(formData.get("note") ?? "") || null,
  });
  if (error) throw error;
  await supabase.from("items").update({ status: "sold" }).eq("id", item.id);
  redirect("/ventes/nouvelle?ok=1");
}
