# Back-office THE PLACE TO DIG (privé)

Outil interne qui regroupe les 4 comptes vendeur Discogs, le stock par déposant et le calcul des commissions du contrat de dépôt-vente.

- `src/lib/commission.ts` : règles du contrat (30 % Discogs, 40 % direct, forfait 2,50 € sous 12 €, frais 14,5 % sur Discogs) et tests (`npm test`).
- `src/lib/discogs.ts` : client Discogs côté serveur (stock, commandes, identité), espacement des appels pour la limite de 60 req/min.
- `supabase/migrations/0001_init.sql` : schéma (comptes, déposants, disques, ventes, décomptes) avec RLS réservée aux administrateurs.

## Secrets (jamais dans le code)
Variables d'environnement à définir chez l'hébergeur :
- `DISCOGS_TOKEN_6288901`, `DISCOGS_TOKEN_25847715`, `DISCOGS_TOKEN_26629669`, `DISCOGS_TOKEN_4724882`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

## Conditions Discogs
Usage privé des données de vente et des images. Afficher « Data provided by Discogs » avec lien et la mention de non-affiliation. Données rafraîchies à moins de 6 h.
