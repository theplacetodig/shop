"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseForUser } from "@/lib/supabase/server";

export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await supabaseForUser();
  // shouldCreateUser: false -> personne ne peut se créer un compte depuis cette page.
  await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth/callback` },
  });
  redirect("/login?envoye=1");
}
