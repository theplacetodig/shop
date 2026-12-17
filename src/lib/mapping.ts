/** Fonctions pures de conversion Discogs -> base, testables sans réseau. */
import { computeSplit, type ContractRules, DEFAULT_RULES } from "./commission";

/**
 * Lit le code du déposant noté dans le champ privé « Location » (ou « External ID »)
 * d'une annonce Discogs. Accepte « LB », « LB-12 », « [GD] bac 3 », « mds/04 »...
 * Renvoie null si aucun code connu n'est trouvé.
 */
export function parseDepositorCode(
  fields: (string | null | undefined)[],
  knownCodes: string[],
): string | null {
  const known = new Set(knownCodes.map((c) => c.toUpperCase()));
  for (const field of fields) {
    if (!field) continue;
    const tokens = field.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
    for (const t of tokens) if (known.has(t)) return t;
  }
  return null;
}

const LISTING_STATUS: Record<string, "listed" | "sold" | "draft" | "in_stock"> = {
  "For Sale": "listed",
  Sold: "sold",
  Draft: "draft",
  Expired: "in_stock",
  Suspended: "in_stock",
};

export function listingStatus(s: string) {
  return LISTING_STATUS[s] ?? "in_stock";
}

/** Statuts de commande Discogs qui valent vente encaissée. */
export const PAID_ORDER_STATUSES = new Set([
  "Payment Received",
  "In Progress",
  "Shipped",
  "Merged",
]);

export function isPaidOrder(status: string) {
  return PAID_ORDER_STATUSES.has(status);
}

export interface OrderItemSale {
  listingId: number;
  price: number;
  soldAt: string;
  orderId: string;
  fees: number;
  commission: number;
  depositorShare: number;
}

/** Une ligne de vente par disque d'une commande. Le port n'est pas réparti sur les disques. */
export function salesFromOrder(
  order: { id: string; created: string; status: string; items: { id: number; price: { value: number } }[] },
  rules: ContractRules = DEFAULT_RULES,
): OrderItemSale[] {
  if (!isPaidOrder(order.status)) return [];
  return order.items.map((it) => {
    const s = computeSplit(it.price.value, "discogs", rules);
    return {
      listingId: it.id,
      price: s.price,
      soldAt: order.created,
      orderId: order.id,
      fees: s.fees,
      commission: s.commission,
      depositorShare: s.depositorShare,
    };
  });
}

/** Trimestre civil contenant une date : bornes incluses au format AAAA-MM-JJ. */
export function quarterOf(date: Date): { label: string; start: string; end: string } {
  const y = date.getUTCFullYear();
  const q = Math.floor(date.getUTCMonth() / 3);
  const start = new Date(Date.UTC(y, q * 3, 1));
  const end = new Date(Date.UTC(y, q * 3 + 3, 0));
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { label: `T${q + 1} ${y}`, start: iso(start), end: iso(end) };
}
