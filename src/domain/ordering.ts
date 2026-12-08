import type { OrganizationNode } from "./model";
import metadata from "../assets/symbols.json";
const commandIds = new Set(
  metadata
    .filter((s) =>
      ["C.2.1", "C.2.2", "C.2.3", "E.2.19", "E.2.20"].includes(s.reference),
    )
    .map((s) => s.id),
);
export function isCommandVehicle(n: OrganizationNode): boolean {
  return (
    n.commandVehicle ??
    (commandIds.has(n.symbolId) ||
      /\b(ELW|KdoW|FüKW|FüKomKW)\b|Führungsfahrzeug|Einsatzleitwagen|Kommandowagen/i.test(
        n.label,
      ))
  );
}
export function compareNodes(a: OrganizationNode, b: OrganizationNode): number {
  const leadership = Number(isCommandVehicle(b)) - Number(isCommandVehicle(a));
  if (leadership) return leadership;
  const number = (n: OrganizationNode) =>
    /^\d+$/.test(n.number.trim()) ? Number(n.number) : Infinity;
  const x = number(a),
    y = number(b);
  return x === y ? 0 : x < y ? -1 : 1;
}
