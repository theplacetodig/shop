import { describe, expect, it } from "vitest";
import { parseDepositorCode, salesFromOrder, quarterOf, listingStatus } from "./mapping";

const CODES = ["LB", "GD", "JG", "MDS", "ZW", "MOI"];

describe("parseDepositorCode", () => {
  it.each([
    ["LB", "LB"], ["LB-12", "LB"], ["[gd] bac 3", "GD"], ["mds/04", "MDS"], ["Bac ZW", "ZW"],
  ])("lit %s", (input, code) => {
    expect(parseDepositorCode([input], CODES)).toBe(code);
  });
  it("renvoie null si rien de connu", () => {
    expect(parseDepositorCode(["bac 3", null, ""], CODES)).toBeNull();
  });
  it("prend l'external_id si location est vide", () => {
    expect(parseDepositorCode([undefined, "JG"], CODES)).toBe("JG");
  });
  it("ne confond pas un code avec un morceau de mot", () => {
    expect(parseDepositorCode(["GLBX"], CODES)).toBeNull();
  });
});

describe("salesFromOrder", () => {
  const order = {
    id: "6288901-42", created: "2026-11-02T10:00:00Z", status: "Shipped",
    items: [{ id: 1, price: { value: 100 } }, { id: 2, price: { value: 10 } }],
  };
  it("crée une vente par disque avec la part déposant du contrat", () => {
    const s = salesFromOrder(order);
    expect(s.map((x) => x.depositorShare)).toEqual([55.5, 6.05]);
  });
  it("ignore les commandes non payées ou annulées", () => {
    expect(salesFromOrder({ ...order, status: "Cancelled (Non-Paying Buyer)" })).toEqual([]);
    expect(salesFromOrder({ ...order, status: "Invoice Sent" })).toEqual([]);
  });
});

describe("quarterOf", () => {
  it("donne les bornes du trimestre", () => {
    expect(quarterOf(new Date("2026-11-15T00:00:00Z"))).toEqual({ label: "T4 2026", start: "2026-10-01", end: "2026-12-31" });
    expect(quarterOf(new Date("2026-02-01T00:00:00Z")).end).toBe("2026-03-31");
  });
});

describe("listingStatus", () => {
  it("traduit les statuts Discogs", () => {
    expect(listingStatus("For Sale")).toBe("listed");
    expect(listingStatus("Sold")).toBe("sold");
    expect(listingStatus("???")).toBe("in_stock");
  });
});
