import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const lock = JSON.parse(
  fs.readFileSync(path.join(root, "package-lock.json"), "utf8"),
);
const entries = [];
for (const [location, info] of Object.entries(lock.packages)) {
  if (!location || (info.dev && !/node_modules\/workbox-/.test(location)))
    continue;
  const dir = path.join(root, location),
    packageFile = path.join(dir, "package.json");
  if (!fs.existsSync(packageFile)) continue;
  const p = JSON.parse(fs.readFileSync(packageFile, "utf8"));
  const files = fs
    .readdirSync(dir)
    .filter((name) => /^(license|licence|copying|notice)(\.|$)/i.test(name));
  const notices = files
    .filter((name) => fs.statSync(path.join(dir, name)).isFile())
    .map((name) => fs.readFileSync(path.join(dir, name), "utf8"))
    .join("\n\n");
  entries.push({
    name: p.name,
    version: p.version,
    license: p.license || info.license || "Siehe Paket",
    notices,
  });
}
entries.sort((a, b) => a.name.localeCompare(b.name));
const doc =
  "# Drittanbieter-Hinweise – FunkPlan BOS\n\nAutomatisch aus den installierten Laufzeitpaketen und ausgelieferten Workbox-Komponenten erzeugt. Die BBK/BABZ-Grafiken sind separat in docs/SYMBOL_SOURCES.md behandelt. Nicht alle optionalen Pakete werden zur Laufzeit verwendet.\n\n" +
  entries
    .map(
      (p) =>
        `## ${p.name} ${p.version}\n\nLizenz: ${p.license}\n\n\`\`\`text\n${p.notices || "Keine separate Lizenzdatei im installierten Paket; Lizenzangabe aus package.json beachten."}\n\`\`\`\n`,
    )
    .join("\n");
fs.writeFileSync(path.join(root, "THIRD_PARTY_NOTICES.md"), doc);
fs.mkdirSync(path.join(root, "public"), { recursive: true });
fs.writeFileSync(path.join(root, "public/third-party-notices.txt"), doc);
fs.copyFileSync(
  path.join(root, "docs/SYMBOL_SOURCES.md"),
  path.join(root, "public/symbol-sources.txt"),
);
console.log(`${entries.length} Lizenzhinweise erzeugt.`);
