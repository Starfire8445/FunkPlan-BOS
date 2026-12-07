import { openDB } from "idb";
import {
  defaultSettings,
  type ApplicationSettings,
  type CatalogEntry,
  type Project,
  type SymbolDefinition,
  type Template,
} from "../domain/model";
import { migrateProject } from "./files";
import { safeLogo, sanitizeSvg } from "./sanitize";

const database = () =>
  openDB("funkplan-bos", 1, {
    upgrade(db) {
      db.createObjectStore("state");
    },
  });
let writes = Promise.resolve();
function write<T>(operation: () => Promise<T>): Promise<T> {
  const next = writes.then(operation);
  writes = next.then(
    () => {},
    () => {},
  );
  return next;
}
export type Preferences = {
  favorites: string[];
  entries: CatalogEntry[];
  symbols: SymbolDefinition[];
  settings: ApplicationSettings;
};
export const defaultPreferences = (): Preferences => ({
  favorites: [],
  entries: [],
  symbols: [],
  settings: { ...defaultSettings },
});
export async function saveSession(project: Project) {
  return write(async () => {
    const db = await database();
    await db.put("state", project, "session");
    db.close();
  });
}
export async function loadSession(): Promise<Project | undefined> {
  const db = await database();
  const raw = await db.get("state", "session");
  db.close();
  return raw ? migrateProject(raw) : undefined;
}
export async function savePreferences(p: Preferences) {
  return write(async () => {
    const db = await database();
    await db.put("state", p, "preferences");
    db.close();
  });
}
export async function loadPreferences(): Promise<Preferences> {
  const db = await database();
  const saved = (await db.get("state", "preferences")) as
    Preferences | undefined;
  db.close();
  if (!saved) return defaultPreferences();
  return {
    ...defaultPreferences(),
    ...saved,
    settings: {
      ...defaultSettings,
      ...saved.settings,
      logo: safeLogo(saved.settings.logo),
    },
    symbols: saved.symbols.map((s) => ({ ...s, svg: sanitizeSvg(s.svg) })),
  };
}
export async function loadTemplates(): Promise<Template[]> {
  const db = await database();
  const raw = (await db.get("state", "templates")) as Template[] | undefined;
  db.close();
  return (raw || []).map((t) => ({ ...t, project: migrateProject(t.project) }));
}
export async function saveTemplates(templates: Template[]) {
  return write(async () => {
    const db = await database();
    await db.put("state", templates, "templates");
    db.close();
  });
}
export async function clearLocalData() {
  return write(async () => {
    const db = await database();
    await db.clear("state");
    db.close();
  });
}
