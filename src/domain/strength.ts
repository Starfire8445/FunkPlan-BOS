import type { OrganizationNode } from "./model";
export type StrengthParts = NonNullable<OrganizationNode["strengthParts"]>;
export function strengthParts(n: OrganizationNode): StrengthParts | undefined {
  if (n.strengthParts) return n.strengthParts;
  const values = n.strength.split("/").map((s) => Number(s.trim()));
  if (!n.strength || values.some((v) => !Number.isInteger(v) || v < 0))
    return undefined;
  if (values.length === 4)
    return { leaders: values[0], groupLeaders: values[1], crew: values[2] };
  if (values.length === 3)
    return { leaders: 0, groupLeaders: values[0], crew: values[1] };
  return undefined;
}
export function strengthText(n: OrganizationNode): string {
  if (!n.strengthParts) return n.strength;
  const { leaders, groupLeaders, crew } = n.strengthParts;
  return `${leaders}/${groupLeaders}/${crew}/${leaders + groupLeaders + crew}`;
}
