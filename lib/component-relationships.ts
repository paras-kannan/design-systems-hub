import distributionJson from "@/scripts/output/component-name-distribution.json";
import validationJson from "@/scripts/output/component-url-validation.json";
import buttonScreenshotsJson from "@/scripts/output/button-screenshot-test.json";
import coverScreenshotsJson from "@/scripts/output/cover-screenshot-matches.json";
import previewBackgroundsJson from "@/scripts/output/preview-backgrounds.json";
import capturedCoversJson from "@/scripts/output/covers.json";
import { getCatalog } from "./catalog";

type RelationshipType = "primary" | "alias" | "specialized";

type NameDistributionEntry = { name: string; relationshipType: RelationshipType; systems: number };

type DistributionMap = Record<string, {
  canonicalName: string;
  systemCoverage: number;
  implementationCount: number;
  names: NameDistributionEntry[];
}>;

export type MatchedSystem = {
  systemId: string;
  systemName: string;
  matchedComponentName: string;
  relationshipType: RelationshipType;
  componentUrl: string;
  verified: boolean;
};

type RawRelationship = MatchedSystem & { canonicalComponentId: string };

const distribution = distributionJson as DistributionMap;
const relationships = (validationJson as { relationships: RawRelationship[] }).relationships;

export function getVerifiedSystemCount(componentSlug: string): number {
  return distribution[componentSlug]?.systemCoverage ?? 0;
}

export function getNameDistribution(componentSlug: string): NameDistributionEntry[] {
  return distribution[componentSlug]?.names ?? [];
}

export function getMatchedSystems(componentSlug: string): MatchedSystem[] {
  return relationships
    .filter((relationship) => relationship.canonicalComponentId === componentSlug)
    .sort((a, b) => a.systemName.localeCompare(b.systemName));
}

export type Implementation = MatchedSystem & {
  screenshotPath: string | null;
  sourceBackground: string | null;
  previewBackground: string | null;
  tech: string[];
  features: string[];
};

const PREVIEW_BACKGROUNDS = previewBackgroundsJson as Record<string, string>;

// Only the Button test run has real, Playwright-verified screenshots so far.
// Other components intentionally get no screenshotPath (renders as a
// placeholder) rather than a guessed or reused image.
const SCREENSHOTS_BY_COMPONENT: Record<string, Map<string, string>> = {
  button: new Map(
    (buttonScreenshotsJson as Array<{ systemId: string; matchedComponentName: string; screenshotPath: string | null; status: string }>)
      .filter((entry) => entry.status === "exact-component-found" && entry.screenshotPath)
      .map((entry) => [`${entry.systemId}::${entry.matchedComponentName}`, entry.screenshotPath as string]),
  ),
};

const SOURCE_BACKGROUNDS_BY_COMPONENT: Record<string, Map<string, string>> = {
  button: new Map(
    (buttonScreenshotsJson as Array<{ systemId: string; matchedComponentName: string; sourceBackground?: string | null; status: string }>)
      .filter((entry) => entry.status === "exact-component-found" && entry.sourceBackground)
      .map((entry) => [`${entry.systemId}::${entry.matchedComponentName}`, entry.sourceBackground as string]),
  ),
};

// Manually curated cover screenshots (dropped into public/screenshots/components cover
// and matched to a system + component by filename via scripts/match-cover-screenshots.ts).
// These take priority over the auto-captured Playwright screenshots above.
const COVER_SCREENSHOTS = new Map(
  (coverScreenshotsJson as { matches: Array<{ file: string; systemId: string; matchedComponentName: string }> }).matches.map(
    (entry) => [`${entry.systemId}::${entry.matchedComponentName}`, `/screenshots/${encodeURIComponent("components cover")}/${encodeURIComponent(entry.file)}`],
  ),
);

// Captured with `npm run covers` using the per site rules in
// scripts/covers/sites.ts. Only fills gaps: the covers above always win.
const CAPTURED_COVERS = capturedCoversJson as Record<string, { status: string; image?: string; background?: string }>;

function featureTags(system: ReturnType<typeof getCatalog>[number]): string[] {
  const tags: string[] = [];
  if (system.storybook_url) tags.push("Examples");
  if ((system.guidance ?? []).length > 0) tags.push("Guidelines");
  if (system.guidance?.includes("accessibility")) tags.push("Accessibility");
  if (system.has_designers_kit || system.figma_url || system.sketch_url) tags.push("Design kit");
  if (system.tokens_url || system.token_format) tags.push("Tokens");
  return tags;
}

export function getImplementations(componentSlug: string): Implementation[] {
  const catalogById = new Map(getCatalog().map((system) => [system.id, system]));
  const screenshots = SCREENSHOTS_BY_COMPONENT[componentSlug];
  const sourceBackgrounds = SOURCE_BACKGROUNDS_BY_COMPONENT[componentSlug];

  return getMatchedSystems(componentSlug).map((match) => {
    const system = catalogById.get(match.systemId);
    const key = `${match.systemId}::${match.matchedComponentName}`;
    const existingCover = screenshots?.get(key) ?? COVER_SCREENSHOTS.get(key);
    const captured = existingCover ? undefined : CAPTURED_COVERS[key];
    const screenshotPath = existingCover ?? captured?.image ?? null;
    const sourceBackground = sourceBackgrounds?.get(key) ?? captured?.background ?? null;
    return {
      ...match,
      screenshotPath,
      sourceBackground,
      previewBackground: sourceBackground ?? (screenshotPath ? (PREVIEW_BACKGROUNDS[screenshotPath] ?? null) : null),
      tech: system?.frameworks ?? [],
      features: system ? featureTags(system) : [],
    };
  });
}
