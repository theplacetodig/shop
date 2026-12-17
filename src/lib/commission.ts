/**
 * Calcul de la part déposant selon le contrat de dépôt-vente THE PLACE TO DIG.
 *
 * Règles du contrat (modèle Warin, identique pour tous les déposants) :
 * - Prix < 12 € : commission fixe de 2,50 € par vinyle vendu.
 * - Prix >= 12 € sur Discogs : commission de 30 % du prix TTC.
 * - Vente directe (salon, convention, rdv) : commission de 40 % du prix TTC.
 * - Ventes Discogs : frais Discogs + PayPal forfaitaires de 14,5 % du prix, à la charge du déposant.
 * - Le port est payé par l'acheteur et n'entre pas dans le calcul.
 *
 * Exemples du contrat : 100 € Discogs -> 55,50 € ; 100 € direct -> 60 €.
 *
 * Points à confirmer avec Carlos (choix par défaut ci-dessous, réglables) :
 * - Prix exactement égal à 12 € : traité comme ">= 12" (pourcentage).
 * - Forfait 2,50 € appliqué aussi aux ventes directes sous 12 €.
 */

export type Channel = "discogs" | "direct";

export interface ContractRules {
  flatThreshold: number; // en euros, prix strictement inférieur -> forfait
  flatCommission: number;
  discogsRate: number;
  directRate: number;
  discogsFeesRate: number;
  flatAppliesToDirect: boolean;
}

export const DEFAULT_RULES: ContractRules = {
  flatThreshold: 12,
  flatCommission: 2.5,
  discogsRate: 0.3,
  directRate: 0.4,
  discogsFeesRate: 0.145,
  flatAppliesToDirect: true,
};

export interface Split {
  price: number;
  fees: number;
  commission: number;
  depositorShare: number;
}

const toCents = (eur: number) => Math.round(eur * 100);
const fromCents = (c: number) => c / 100;

export function computeSplit(
  price: number,
  channel: Channel,
  rules: ContractRules = DEFAULT_RULES,
): Split {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`Prix invalide : ${price}`);
  }
  const p = toCents(price);
  const fees = channel === "discogs" ? Math.round(p * rules.discogsFeesRate) : 0;

  const isFlat =
    price < rules.flatThreshold && (channel === "discogs" || rules.flatAppliesToDirect);
  const commission = isFlat
    ? toCents(rules.flatCommission)
    : Math.round(p * (channel === "discogs" ? rules.discogsRate : rules.directRate));

  return {
    price: fromCents(p),
    fees: fromCents(fees),
    commission: fromCents(commission),
    depositorShare: fromCents(p - fees - commission),
  };
}
