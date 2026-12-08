export const analogSettings = {
  "G/U": "Gegensprechen / Unterband",
  "G/O": "Gegensprechen / Oberband",
  "W/U": "Wechselsprechen / Unterband",
  "W/O": "Wechselsprechen / Oberband",
  "bG/U": "Bedingtes Gegensprechen / Unterband",
  "bG/O": "Bedingtes Gegensprechen / Oberband",
} as const;
export type AnalogSetting = keyof typeof analogSettings;
const suffix = /(?:^|\s+)(bG|G|W)\s*\/?\s*(U|O)\s*$/i;
export function analogSetting(name: string): AnalogSetting | "" {
  const found = suffix.exec(name);
  return found
    ? (`${found[1].length === 2 ? "bG" : found[1].toUpperCase()}/${found[2].toUpperCase()}` as AnalogSetting)
    : "";
}
export function analogName(name: string, setting: AnalogSetting | ""): string {
  const base = name.replace(suffix, "").trim();
  return [base, setting].filter(Boolean).join(" ");
}
