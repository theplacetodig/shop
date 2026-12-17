"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export async function addDepositor(formData: FormData) {
  const { supabase } = await requireAdmin();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{2,6}$/.test(code)) throw new Error("Code : 2 à 6 lettres ou chiffres");
  const { error } = await supabase.from("depositors").insert({
    code,
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim() || null,
    is_house: formData.get("is_house") === "on",
  });
  if (error) throw error;
  revalidatePath("/deposants");
}
