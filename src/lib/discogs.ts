/**
 * Client Discogs minimal, côté serveur uniquement.
 * - Un token personnel par compte vendeur, lu dans DISCOGS_TOKEN_<seller_id>.
 * - Limite Discogs : ~60 requêtes/min par compte authentifié -> on espace les appels.
 * - Conditions API : données Marketplace et images = usage privé uniquement ;
 *   afficher « Data provided by Discogs » avec lien ; données de moins de 6 h.
 */
import "server-only";

const API = "https://api.discogs.com";
const USER_AGENT = "TPTDBackoffice/0.1";
const MIN_INTERVAL_MS = 1100;

export const SELLER_IDS = [6288901, 25847715, 26629669, 4724882] as const;

export function tokenFor(sellerId: number): string {
  const token = process.env[`DISCOGS_TOKEN_${sellerId}`];
  if (!token) throw new Error(`Token Discogs manquant pour le compte ${sellerId}`);
  return token;
}

export class DiscogsClient {
  private last = 0;
  constructor(private readonly token: string) {}

  async get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    const wait = this.last + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.last = Date.now();

    const url = new URL(API + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await fetch(url, {
      headers: { Authorization: `Discogs token=${this.token}`, "User-Agent": USER_AGENT },
      cache: "no-store",
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 60_000));
      return this.get(path, params);
    }
    if (!res.ok) throw new Error(`Discogs ${res.status} sur ${url.pathname}`);
    return res.json() as Promise<T>;
  }

  identity() {
    return this.get<{ id: number; username: string }>("/oauth/identity");
  }

  async *paginate<T>(path: string, key: string, params: Record<string, string | number> = {}) {
    let page = 1;
    for (;;) {
      const data = await this.get<Record<string, unknown> & { pagination: { pages: number } }>(
        path, { ...params, per_page: 100, page },
      );
      for (const row of (data[key] as T[]) ?? []) yield row;
      if (page >= data.pagination.pages) break;
      page++;
    }
  }

  inventory(username: string, status = "All") {
    return this.paginate<DiscogsListing>(`/users/${encodeURIComponent(username)}/inventory`, "listings", { status });
  }

  orders(params: { created_after?: string; status?: string } = {}) {
    return this.paginate<DiscogsOrder>("/marketplace/orders", "orders", params);
  }
}

export interface DiscogsListing {
  id: number;
  status: string; // "For Sale" | "Draft" | "Expired" | "Sold" ...
  price: { value: number; currency: string };
  condition: string;
  sleeve_condition: string;
  comments: string;
  location?: string;
  external_id?: string;
  posted: string;
  release: {
    id: number; artist: string; title: string; format: string;
    catalog_number: string; year: number; thumbnail: string; description: string;
  };
}

export interface DiscogsOrder {
  id: string;
  status: string;
  created: string;
  total: { value: number; currency: string };
  shipping: { value: number; currency: string };
  fee: { value: number; currency: string };
  items: { id: number; price: { value: number; currency: string }; release: { id: number; description: string } }[];
}
