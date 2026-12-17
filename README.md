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

## Écrans
- `/login` : connexion par lien e-mail (aucune inscription possible ; seuls les comptes listés dans `app_admins` entrent).
- `/` : ventes et commissions du trimestre, montant à reverser par déposant, état des synchros, disques sans déposant.
- `/stock` : stock unifié des comptes Discogs, filtres par déposant, statut, recherche.
- `/deposants` et `/deposants/[code]` : fiches déposants (stock, ventes, à reverser, décompte).
- `/ventes/nouvelle` : saisie d'une vente directe (40 %, forfait 2,50 € sous 12 €).
- `/decompte/[code]?debut=AAAA-MM-JJ&fin=AAAA-MM-JJ` : décompte au format Excel (CSV ; séparateur `;`).

## Rattacher un disque à un déposant
Mettre le code du déposant (ex. `LB`) dans le champ privé « Location » (ou « External ID ») de l'annonce Discogs.

## Synchro
`/api/sync` (protégé par `CRON_SECRET`). Sur l'offre gratuite Vercel, une tâche planifiée tourne une fois par jour (`vercel.json`). Les conditions Discogs demandent des données de moins de 6 h : prévoir une planification plus fréquente (Supabase `pg_cron` + `pg_net`, ou offre Vercel Pro).

## Mise en route (après accord)
1. Créer un projet Supabase, exécuter `supabase/migrations/0001_init.sql`.
2. Créer l'utilisateur de Carlos dans Supabase Auth, puis `insert into app_admins values ('<uuid>')`.
3. Ajouter les déposants dans `/deposants` (les données personnelles ne sont pas dans le code).
4. Déployer sur Vercel avec les variables d'environnement ci-dessus.
