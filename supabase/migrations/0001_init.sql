-- Schéma initial du back-office THE PLACE TO DIG.
-- Tout est privé : RLS activée partout, accès réservé aux comptes listés dans app_admins.

create table app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_admins where user_id = auth.uid());
$$;

-- Les 4 comptes vendeur Discogs. Les tokens ne sont PAS ici : ils vivent dans
-- les variables d'environnement (DISCOGS_TOKEN_<seller_id>).
create table discogs_accounts (
  seller_id   bigint primary key,
  username    text unique,
  label       text,
  last_synced_at timestamptz
);

create table depositors (
  id     uuid primary key default gen_random_uuid(),
  code   text unique not null,          -- ex. LB, GD, MDS, ZW, MOI
  name   text not null,
  email  text,
  paypal text,
  is_house boolean not null default false, -- stock propre à TPTD (pas de commission)
  contract_signed_on date,
  created_at timestamptz not null default now()
);

create type item_status as enum ('in_stock', 'listed', 'sold', 'returned', 'draft');

create table items (
  id uuid primary key default gen_random_uuid(),
  depositor_id uuid references depositors(id),
  account_seller_id bigint references discogs_accounts(seller_id),
  discogs_listing_id bigint unique,
  discogs_release_id bigint,
  artist text,
  title  text,
  label  text,
  catno  text,
  format text,
  year   int,
  media_condition  text,
  sleeve_condition text,
  price  numeric(10,2),
  currency text default 'EUR',
  location text,
  comments text,
  thumbnail_url text,
  status item_status not null default 'in_stock',
  listed_at timestamptz,
  updated_at timestamptz not null default now()
);
create index on items (depositor_id);
create index on items (status);

create type sale_channel as enum ('discogs', 'direct');

create table sales (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references items(id),
  depositor_id uuid references depositors(id),
  channel sale_channel not null,
  sold_at timestamptz not null,
  price numeric(10,2) not null,       -- prix TTC du disque, hors port
  shipping numeric(10,2) default 0,   -- payé par l'acheteur
  fees numeric(10,2) not null,        -- 14,5 % sur Discogs, 0 en direct
  commission numeric(10,2) not null,
  depositor_share numeric(10,2) not null,
  discogs_order_id text,
  payout_id uuid,
  note text,
  created_at timestamptz not null default now(),
  unique (discogs_order_id, item_id)
);
create index on sales (depositor_id, sold_at);

-- Décomptes trimestriels versés par PayPal.
create table payouts (
  id uuid primary key default gen_random_uuid(),
  depositor_id uuid not null references depositors(id),
  period_start date not null,
  period_end   date not null,
  amount numeric(10,2) not null,
  paid_at timestamptz,
  paypal_ref text
);
alter table sales add constraint sales_payout_fk foreign key (payout_id) references payouts(id);

-- RLS : rien n'est lisible sans être admin. Le service de synchro utilise la clé service_role côté serveur.
do $$
declare t text;
begin
  foreach t in array array['app_admins','discogs_accounts','depositors','items','sales','payouts'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy admin_all on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

insert into discogs_accounts (seller_id) values (6288901), (25847715), (26629669), (4724882);
