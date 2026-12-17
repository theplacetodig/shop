import { describe, expect, it } from "vitest";
import { computeSplit, DEFAULT_RULES } from "./commission";

describe("computeSplit", () => {
  it("reproduit l'exemple Discogs du contrat (100 € -> 55,50 €)", () => {
    expect(computeSplit(100, "discogs")).toEqual({
      price: 100, fees: 14.5, commission: 30, depositorShare: 55.5,
    });
  });

  it("reproduit l'exemple vente directe du contrat (100 € -> 60 €)", () => {
    expect(computeSplit(100, "direct")).toEqual({
      price: 100, fees: 0, commission: 40, depositorShare: 60,
    });
  });

  it("applique le forfait 2,50 € sous 12 € sur Discogs, frais compris", () => {
    // 10 € : frais 1,45 € ; commission 2,50 € ; part 6,05 €
    expect(computeSplit(10, "discogs").depositorShare).toBe(6.05);
  });

  it("applique le forfait en direct sous 12 € par défaut", () => {
    expect(computeSplit(8, "direct").depositorShare).toBe(5.5);
  });

  it("peut désactiver le forfait en direct", () => {
    const rules = { ...DEFAULT_RULES, flatAppliesToDirect: false };
    expect(computeSplit(8, "direct", rules).commission).toBe(3.2);
  });

  it("traite 12 € pile au pourcentage", () => {
    expect(computeSplit(12, "discogs").commission).toBe(3.6);
  });

  it("arrondit au centime", () => {
    const s = computeSplit(13.99, "discogs");
    expect(s.fees + s.commission + s.depositorShare).toBeCloseTo(13.99, 10);
  });

  it("refuse un prix négatif", () => {
    expect(() => computeSplit(-1, "discogs")).toThrow();
  });
});
