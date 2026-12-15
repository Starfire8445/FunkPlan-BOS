import {
  blankProject,
  newNode,
  uid,
  type OrganizationNode,
  type Project,
  type Talkgroup,
} from "./model";
import { defaultSymbol, symbolByReference } from "./symbols";

type SampleCard = Pick<
  NonNullable<Talkgroup["cardDetails"]>,
  "background" | "organizations"
>;
const talk = (
  name: string,
  mode: Talkgroup["mode"],
  card: SampleCard,
): Talkgroup => ({
  name,
  mode,
  cardDetails: { context: "Fiktive Musterplanung", note: "", ...card },
});

const sectionUsers = [
  ["Feuerwehr"],
  ["Feuerwehr", "Rettungsdienst"],
  ["Feuerwehr", "Katastrophenschutz", "THW"],
];
export function exampleProject(): Project {
  const p = blankProject();
  p.metadata = {
    ...p.metadata,
    title: "Brand in einer Gewerbehalle",
    location: "Musterstadt · Gewerbegebiet Nord",
    service: "Feuerwehr Musterstadt",
    planNumber: "MUSTER-001",
    status: "Fiktive Musterplanung",
    revision: "1.0",
  };
  const add = (
    kind: OrganizationNode["kind"],
    label: string,
    parent?: OrganizationNode,
    placement: "main" | "left" | "right" = "main",
  ) => {
    const n = newNode(kind, label);
    n.symbolId = defaultSymbol(kind);
    n.organization = "Feuerwehr";
    p.nodes.push(n);
    if (parent)
      p.hierarchy.push({
        id: uid(),
        parentId: parent.id,
        childId: n.id,
        placement,
        order: p.hierarchy.length,
      });
    return n;
  };
  const dispatch = add("Leitstelle", "Leitstelle Musterstadt");
  dispatch.callsign = "Leitstelle Musterstadt";
  const el = add("Einsatzleitung", "Einsatzleitung", dispatch);
  el.callsign = "Florian Musterstadt EL";
  el.fields = [
    {
      id: uid(),
      label: "Verantwortlich",
      value: "",
      visible: true,
      contact: true,
    },
    { id: uid(), label: "Telefon", value: "", visible: true, contact: true },
  ];
  const support = add("Führungsgruppe", "Führungsunterstützung", el, "left");
  support.symbolId = symbolByReference("D.1.7");
  const staging = add(
    "Bereitstellungsraum",
    "Bereitstellungsraum",
    el,
    "right",
  );
  staging.callsign = "Muster BSR";
  const sections = ["Brandbekämpfung", "Menschenrettung", "Logistik"].map(
    (name, i) => {
      const n = add("Einsatzabschnitt", name, el);
      n.number = String(i + 1);
      n.callsign = `Muster EA ${i + 1}`;
      n.childrenLayout = i === 1 ? "horizontal" : "vertical";
      n.internalTalkgroups = [
        talk(`MUSTER_INTERN_${i + 1}`, "DMO", {
          organizations: sectionUsers[i],
        }),
      ];
      return n;
    },
  );
  const group = add("Gruppe", "Löschgruppe 1", sections[0]);
  group.strengthParts = { leaders: 0, groupLeaders: 1, crew: 8 };
  const engine = add("Fahrzeug", "Löschgruppenfahrzeug", sections[0]);
  engine.symbolId = symbolByReference("C.2.7");
  engine.callsign = "Muster LF 1";
  const ladder = add("Fahrzeug", "Drehleiter", sections[1]);
  ladder.symbolId = symbolByReference("C.2.16");
  ladder.callsign = "Muster DLK 1";
  const rescue = add("Trupp", "Rettungstrupp", sections[1]);
  rescue.symbolId = symbolByReference("1.1");
  const logistics = add("Fahrzeug", "Gerätewagen Logistik", sections[2]);
  logistics.symbolId = symbolByReference("C.2.22");
  const supply = add("Gruppe", "Versorgung", sections[2]);
  supply.symbolId = symbolByReference("G.1.1");
  const comm = (
    sourceId: string,
    targetIds: string[],
    talkgroups: Talkgroup[],
    label: string,
    additional = false,
  ) =>
    p.communications.push({
      id: uid(),
      sourceId,
      targetIds,
      talkgroups,
      label,
      additional,
    });
  comm(
    dispatch.id,
    [el.id],
    [
      talk("MUSTER_BOS", "TMO", {
        background: "regional",
        organizations: [
          "Feuerwehr",
          "Rettungsdienst",
          "Katastrophenschutz",
          "Polizei",
        ],
      }),
    ],
    "Anbindung Leitstelle",
  );
  comm(
    el.id,
    sections.map((n) => n.id),
    [
      talk("MUSTER_FÜHRUNG", "TMO", {
        background: "pool",
        organizations: ["Feuerwehr", "Rettungsdienst", "Katastrophenschutz"],
      }),
    ],
    "Gemeinsame Führung",
  );
  comm(
    el.id,
    [support.id],
    [
      talk("MUSTER_STAB", "TMO", {
        background: "general",
        organizations: ["Feuerwehr"],
      }),
    ],
    "Führungsunterstützung",
  );
  comm(
    el.id,
    [staging.id],
    [
      talk("MUSTER_BSR", "TMO", {
        background: "regional",
        organizations: sectionUsers[2],
      }),
      talk("MUSTER_RESERVE", "DMO", { organizations: ["Feuerwehr"] }),
    ],
    "Bereitstellungsraum",
  );
  sections.forEach((s, i) =>
    comm(
      s.id,
      p.hierarchy.filter((r) => r.parentId === s.id).map((r) => r.childId),
      [talk(`MUSTER_EA_${i + 1}`, "DMO", { organizations: sectionUsers[i] })],
      `Kommunikation EA ${i + 1}`,
    ),
  );
  comm(
    staging.id,
    [supply.id],
    [
      talk("MUSTER_LOGISTIK", "TMO", {
        background: "overregional",
        organizations: sectionUsers[2],
      }),
    ],
    "Zusätzliche Abstimmung",
    true,
  );
  for (const n of p.nodes) {
    n.shortName = n.callsign;
    n.callsign = "";
  }
  return p;
}
