import { expect, it } from "vitest";
import { toExcelCsv } from "./csv";

it("produit un CSV lisible par Excel en français", () => {
  const csv = toExcelCsv(["Disque", "Part"], [['Artiste; "Titre"', 55.5]]);
  expect(csv).toBe('\uFEFFDisque;Part\r\n"Artiste; ""Titre""";55,50\r\n');
});
