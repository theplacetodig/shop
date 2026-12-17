import "server-only";
import { redirect } from "next/navigation";
import { supabaseForUser } from "./supabase/server";

/** Vérifie que l'utilisateur est connecté ET administrateur, sinon renvoie vers /login. */
export async function requireAdmin() {
  const supabase = await supabaseForUser();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/login?refuse=1");
  return { supabase, user };
}
