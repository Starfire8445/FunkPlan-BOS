import { describe, expect, it } from "vitest";
import { analogCatalog } from "./analog-catalog";
import { analogName, analogSetting, analogSettings } from "./analog-settings";
import { blankProject, newNode } from "./model";
import { parseProject } from "../lib/files";
import { buildScene } from "../render/scene";

describe("Analoge Betriebsart und Bandlage", () => {
  it("liest und ersetzt sämtliche Kombinationen, ohne Kanal oder Bezeichnung zu verlieren", () => {
    for (const setting of Object.keys(
      analogSettings,
    ) as (keyof typeof analogSettings)[]) {
      const name = analogName("4m Kanal 467 G/U", setting);
      expect(name).toBe(`4m Kanal 467 ${setting}`);
      expect(analogSetting(name)).toBe(setting);
      expect(analogName(name, "")).toBe("4m Kanal 467");
    }
    expect(analogSetting("50 w / u")).toBe("W/U");
    expect(analogSetting("467 GU")).toBe("G/U");
    expect(analogSetting(analogName("", "G/U"))).toBe("G/U");
    expect(analogSetting("Eigene Rufgruppe")).toBe("");
    expect(analogName("Eigene W/U-Verbindung 50", "G/O")).toBe(
      "Eigene W/U-Verbindung 50 G/O",
    );
  });
  it("kennzeichnet G/U als 4m-Regelvorbelegung und belegt die ausgewählten 2m-W/U-Profile", () => {
    const four = analogCatalog.filter((e) => e.id.startsWith("analog-4m-"));
    expect(
      four.every(
        (e) =>
          analogSetting(e.name) === "G/U" && e.note.includes("Vorbelegung"),
      ),
    ).toBe(true);
    const two = analogCatalog.filter((e) => e.id.startsWith("analog-2m-"));
    expect(
      two
        .filter((e) => analogSetting(e.name) === "W/U")
        .map((e) => Number(e.id.split("-").at(-1))),
    ).toEqual([20, 21, 25, 31, 50, 53, 55, 56]);
    expect(two.find((e) => e.id === "analog-2m-bos-125")?.name).toBe(
      "2m Kanal 125",
    );
  });
  it("übernimmt eine gewählte Kombination in Projektdatei und Kommunikationsfeld", () => {
    const p = blankProject(),
      a = newNode("Einsatzleitung"),
      b = newNode();
    p.nodes.push(a, b);
    p.hierarchy.push({
      id: "h",
      parentId: a.id,
      childId: b.id,
      placement: "main",
      order: 0,
    });
    p.communications.push({
      id: "c",
      sourceId: a.id,
      targetIds: [b.id],
      talkgroups: [
        { mode: "Analogfunk", name: analogName("4m Kanal 467 G/U", "W/O") },
      ],
      additional: false,
      label: "",
    });
    const restored = parseProject(JSON.stringify(p));
    expect(buildScene(restored, []).routes[0].label?.lines).toEqual([
      "4m Kanal 467 W/O",
    ]);
    expect(restored.communications[0].talkgroups[0].name).toBe(
      "4m Kanal 467 W/O",
    );
  });
});
