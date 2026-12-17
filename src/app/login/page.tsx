import { sendMagicLink } from "./actions";

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  return (
    <main className="mx-auto mt-24 max-w-sm space-y-4 p-6">
      <h1 className="text-xl font-semibold">THE PLACE TO DIG · Back-office</h1>
      {sp.envoye && <p className="text-green-700">Lien de connexion envoyé. Vérifie ta boîte mail.</p>}
      {sp.refuse && <p className="text-red-700">Ce compte n&apos;a pas accès au back-office.</p>}
      <form action={sendMagicLink} className="space-y-3">
        <input name="email" type="email" required placeholder="Ton e-mail"
          className="w-full rounded border px-3 py-2" />
        <button className="w-full rounded bg-black px-3 py-2 text-white">Recevoir un lien de connexion</button>
      </form>
    </main>
  );
}
