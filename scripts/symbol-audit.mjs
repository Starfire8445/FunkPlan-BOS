import { createServer } from "vite";
import { readFile, writeFile } from "node:fs/promises";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
});
try {
  const { symbolAliases } = await server.ssrLoadModule(
    "/src/domain/symbol-search.ts",
  );
  const metadata = JSON.parse(
    await readFile(
      new URL("../src/assets/symbols.json", import.meta.url),
      "utf8",
    ),
  );
  const quote = (s) => '"' + s.replaceAll('"', '""') + '"';
  const rows = metadata.map((s) => {
    const aliases = symbolAliases(s);
    return [
      s.reference,
      s.label,
      aliases.join(" | "),
      aliases.length
        ? "Suchkürzel ergänzt"
        : "Keine gebräuchliche Kurzbezeichnung zugeordnet",
    ];
  });
  await writeFile(
    new URL("../docs/SYMBOL_SEARCH_AUDIT.csv", import.meta.url),
    "\uFEFF" +
      [
        [
          "Referenz",
          "Symbolbezeichnung",
          "Zusätzliche Suchbegriffe",
          "Prüfergebnis",
        ],
        ...rows,
      ]
        .map((row) => row.map(quote).join(";"))
        .join("\n") +
      "\n",
  );
  console.log(
    `${rows.length} Originalsymbole geprüft; ${rows.filter((r) => r[2]).length} mit zusätzlichen Suchbegriffen.`,
  );
} finally {
  await server.close();
}
