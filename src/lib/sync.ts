import "server-only";
import { DiscogsClient, SELLER_IDS } from "./discogs";
import { listingStatus, parseDepositorCode, salesFromOrder } from "./mapping";
import { supabaseService } from "./supabase/server";

export interface SyncReport {
  sellerId: number;
  username?: string;
  listings: number;
  unassigned: number;
  sales: number;
  error?: string;
}

/** Synchronise stock et ventes de tous les comptes dont le token est configuré. */
export async function syncAll(): Promise<SyncReport[]> {
  const db = supabaseService();
  const { data: deps, error } = await db.from("depositors").select("id, code");
  if (error) throw error;
  const codeToId = new Map(deps!.map((d) => [d.code.toUpperCase(), d.id as string]));

  const reports: SyncReport[] = [];
  for (const sellerId of SELLER_IDS) {
    const token = process.env[`DISCOGS_TOKEN_${sellerId}`];
    if (!token) continue;
    const report: SyncReport = { sellerId, listings: 0, unassigned: 0, sales: 0 };
    try {
      await syncAccount(db, new DiscogsClient(token), sellerId, codeToId, report);
    } catch (e) {
      report.error = e instanceof Error ? e.message : String(e);
    }
    reports.push(report);
  }
  return reports;
}

async function syncAccount(
  db: ReturnType<typeof supabaseService>,
  client: DiscogsClient,
  sellerId: number,
  codeToId: Map<string, string>,
  report: SyncReport,
) {
  const { username } = await client.identity();
  report.username = username;
  const { data: account } = await db
    .from("discogs_accounts").select("last_synced_at").eq("seller_id", sellerId).single();
  const startedAt = new Date().toISOString();

  // 1. Stock
  const codes = [...codeToId.keys()];
  let batch: Record<string, unknown>[] = [];
  const flush = async () => {
    if (!batch.length) return;
    const { error } = await db.from("items").upsert(batch, { onConflict: "discogs_listing_id" });
    if (error) throw error;
    batch = [];
  };
  for await (const l of client.inventory(username)) {
    const code = parseDepositorCode([l.location, l.external_id], codes);
    if (!code) report.unassigned++;
    batch.push({
      discogs_listing_id: l.id,
      account_seller_id: sellerId,
      ...(code ? { depositor_id: codeToId.get(code) } : {}),
      discogs_release_id: l.release.id,
      artist: l.release.artist,
      title: l.release.title,
      catno: l.release.catalog_number,
      format: l.release.format,
      year: l.release.year || null,
      media_condition: l.condition,
      sleeve_condition: l.sleeve_condition,
      price: l.price.value,
      currency: l.price.currency,
      location: l.location ?? null,
      comments: l.comments,
      thumbnail_url: l.release.thumbnail,
      status: listingStatus(l.status),
      listed_at: l.posted,
      updated_at: startedAt,
    });
    report.listings++;
    if (batch.length >= 200) await flush();
  }
  await flush();

  // 2. Ventes (depuis la dernière synchro, avec une marge de 7 jours pour les changements de statut)
  const since = account?.last_synced_at
    ? new Date(new Date(account.last_synced_at).getTime() - 7 * 864e5).toISOString()
    : undefined;
  for await (const order of client.orders(since ? { created_after: since } : {})) {
    for (const s of salesFromOrder(order)) {
      const { data: item } = await db
        .from("items").select("id, depositor_id").eq("discogs_listing_id", s.listingId).maybeSingle();
      const { error } = await db.from("sales").upsert(
        {
          item_id: item?.id ?? null,
          depositor_id: item?.depositor_id ?? null,
          channel: "discogs",
          sold_at: s.soldAt,
          price: s.price,
          fees: s.fees,
          commission: s.commission,
          depositor_share: s.depositorShare,
          discogs_order_id: s.orderId,
        },
        { onConflict: "discogs_order_id,item_id" },
      );
      if (error) throw error;
      if (item) await db.from("items").update({ status: "sold" }).eq("id", item.id);
      report.sales++;
    }
  }

  await db.from("discogs_accounts")
    .update({ username, last_synced_at: startedAt }).eq("seller_id", sellerId);
}
