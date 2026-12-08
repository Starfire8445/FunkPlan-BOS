import type { ApplicationSettings, Project } from "./model";
export function projectSettings(p: Project): ApplicationSettings {
  return {
    service: p.metadata.service,
    author: p.metadata.author,
    logo: p.metadata.logo,
    purpose: p.metadata.purpose,
    revision: p.metadata.revision,
    status: p.metadata.status,
    planNumber: p.metadata.planNumber,
    paper: p.print.paper,
    orientation: p.print.orientation,
    view: structuredClone(p.view),
  };
}
export function applySettings(p: Project, s: Partial<ApplicationSettings>) {
  for (const key of [
    "service",
    "author",
    "logo",
    "purpose",
    "revision",
    "status",
    "planNumber",
  ] as const)
    if (s[key] !== undefined) p.metadata[key] = s[key]!;
  if (s.paper) p.print.paper = s.paper;
  if (s.orientation) p.print.orientation = s.orientation;
  if (s.view) p.view = structuredClone(s.view);
}
