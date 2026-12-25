import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { getCatalog } from "../lib/catalog";
import { componentsCatalog } from "../lib/components-catalog";
import type { DesignSystem } from "../lib/types";
import { isAllowed } from "./covers/checks";
import { SITES } from "./covers/sites";

const OUTPUT_PATH = path.join(process.cwd(), "scripts", "output", "component-url-validation.json");
const REQUEST_TIMEOUT_MS = 8000;
const DELAY_BETWEEN_SYSTEMS_MS = 400;

type RelationshipType = "primary" | "alias" | "specialized";

type Relationship = {
  canonicalComponentId: string;
  canonicalComponentName: string;
  systemId: string;
  systemName: string;
  matchedComponentName: string;
  componentUrl: string;
  relationshipType: RelationshipType;
  verified: boolean;
  verificationMethod: "http-200" | "unchecked";
};

type FailureReason =
  | "sitemap-discovery-failed"
  | "component-index-not-found"
  | "javascript-rendered-docs"
  | "storybook"
  | "github-docs"
  | "alias-name-matching-failed"
  | "robots-access-blocked"
  | "site-unreachable"
  | "unknown";

type UnmatchedSystem = { systemId: string; systemName: string; baseUrl: string; status: "zero-results" | "failed"; reason: FailureReason; notes: string };

type FetchOutcome = { text: string | null; status: number | null; networkError: boolean };

async function fetchText(url: string): Promise<FetchOutcome> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const res = await fetch(url, { signal: controller.signal, redirect: "follow" });
    clearTimeout(timeout);
    if (!res.ok) return { text: null, status: res.status, networkError: false };
    return { text: await res.text(), status: res.status, networkError: false };
  } catch {
    return { text: null, status: null, networkError: true };
  }
}

function parseSitemapsFromRobots(robotsTxt: string): string[] {
  const matches = robotsTxt.matchAll(/^sitemap:\s*(\S+)/gim);
  return Array.from(matches, (m) => m[1].trim());
}

function extractCandidateUrls(html: string, baseUrl: string): string[] {
  const hrefs = new Set<string>();
  const hrefRegex = /href=["']([^"'#]+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(html))) {
    try {
      const resolved = new URL(match[1], baseUrl);
      if (resolved.hostname === new URL(baseUrl).hostname) {
        hrefs.add(resolved.toString());
      }
    } catch {
      // ignore unparseable hrefs
    }
  }
  // sitemap.xml <loc> entries
  const locRegex = /<loc>([^<]+)<\/loc>/gi;
  while ((match = locRegex.exec(html))) {
    hrefs.add(match[1].trim());
  }
  return Array.from(hrefs);
}

function slugFromUrl(url: string): string {
  const path = new URL(url).pathname.replace(/\/$/, "");
  return path.split("/").pop() ?? "";
}

const COMPONENT_INDEX_PATHS = [
  "/components", "/docs/components", "/design/components",
  "/patterns", "/ui/components", "/storybook",
];

type CrawlDiagnostics = {
  sitemapTried: boolean;
  sitemapFound: boolean;
  componentIndexFound: boolean;
  sawStorybookSignature: boolean;
  sawBlockedStatus: boolean;
  allRequestsNetworkError: boolean;
  requestCount: number;
  networkErrorCount: number;
};

async function collectCandidateUrls(siteUrl: string): Promise<{ candidates: string[]; diagnostics: CrawlDiagnostics }> {
  const candidates: string[] = [];
  const diagnostics: CrawlDiagnostics = {
    sitemapTried: false, sitemapFound: false, componentIndexFound: false,
    sawStorybookSignature: false, sawBlockedStatus: false,
    allRequestsNetworkError: true, requestCount: 0, networkErrorCount: 0,
  };

  const track = (outcome: FetchOutcome) => {
    diagnostics.requestCount++;
    if (outcome.networkError) diagnostics.networkErrorCount++;
    else diagnostics.allRequestsNetworkError = false;
    if (outcome.status === 401 || outcome.status === 403) diagnostics.sawBlockedStatus = true;
  };

  const robots = await fetchText(new URL("/robots.txt", siteUrl).toString());
  track(robots);
  const sitemapPaths = ["/sitemap.xml", "/sitemap-0.xml", "/sitemap_index.xml"];
  const robotsSitemaps = robots.text ? parseSitemapsFromRobots(robots.text) : [];

  diagnostics.sitemapTried = true;
  for (const sitemapUrl of [...robotsSitemaps, ...sitemapPaths.map((p) => new URL(p, siteUrl).toString())]) {
    const outcome = await fetchText(sitemapUrl);
    track(outcome);
    if (outcome.text) {
      diagnostics.sitemapFound = true;
      candidates.push(...extractCandidateUrls(outcome.text, siteUrl));
    }
    if (candidates.length > 0) break;
  }

  const homepage = await fetchText(siteUrl);
  track(homepage);
  if (homepage.text) {
    if (/storybook/i.test(homepage.text)) diagnostics.sawStorybookSignature = true;
    candidates.push(...extractCandidateUrls(homepage.text, siteUrl));
  }

  if (candidates.length === 0) {
    for (const indexPath of COMPONENT_INDEX_PATHS) {
      const outcome = await fetchText(new URL(indexPath, siteUrl).toString());
      track(outcome);
      if (outcome.text) {
        diagnostics.componentIndexFound = true;
        if (indexPath === "/storybook") diagnostics.sawStorybookSignature = true;
        candidates.push(...extractCandidateUrls(outcome.text, siteUrl));
      }
    }
  }

  return { candidates, diagnostics };
}

function classifyFailure(diagnostics: CrawlDiagnostics, matchedZero: boolean, hasGithubRepo: boolean): FailureReason {
  if (diagnostics.allRequestsNetworkError) return "site-unreachable";
  if (diagnostics.sawBlockedStatus) return "robots-access-blocked";
  if (diagnostics.sawStorybookSignature) return "storybook";
  if (matchedZero) return "alias-name-matching-failed";
  if (!diagnostics.sitemapFound && !diagnostics.componentIndexFound && hasGithubRepo) return "github-docs";
  if (!diagnostics.sitemapFound && !diagnostics.componentIndexFound) return "component-index-not-found";
  if (diagnostics.sitemapTried && !diagnostics.sitemapFound) return "sitemap-discovery-failed";
  return "unknown";
}

async function verifyUrl(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const res = await fetch(url, { method: "GET", signal: controller.signal, redirect: "follow" });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

function tokenize(value: string): string[] {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").split("-").filter(Boolean);
}

function endsWithSequence(words: string[], suffix: string[]): boolean {
  if (suffix.length === 0 || words.length <= suffix.length) return false;
  return words.slice(words.length - suffix.length).join(" ") === suffix.join(" ");
}

function startsWithSequence(words: string[], prefix: string[]): boolean {
  if (prefix.length === 0 || words.length <= prefix.length) return false;
  return words.slice(0, prefix.length).join(" ") === prefix.join(" ");
}

// True when the slug's leading word(s) are themselves another canonical
// component's own primary name (e.g. "radio-button" leads with "radio",
// which is the Radio component's name) - that makes it Radio, not a Button
// variant, even though the slug also ends in "button".
function isOtherCanonicalPrefix(slugWords: string[], currentSlug: string): boolean {
  return componentsCatalog.some((other) => {
    if (other.slug === currentSlug) return false;
    const otherWords = tokenize(other.name);
    return otherWords.length > 0 && startsWithSequence(slugWords, otherWords);
  });
}

function titleCaseWords(words: string[]): string {
  return words.map((word, i) => (i === 0 ? word[0].toUpperCase() + word.slice(1) : word)).join(" ");
}

// Classifies a candidate URL's slug against one canonical component's primary
// name and known aliases. "Specialized" means the canonical/alias name is the
// tail of the slug (e.g. "icon-button" -> Button), which distinguishes a real
// variant ("Icon button") from an unrelated component that merely shares a
// word (e.g. "Icon" itself, or "Button group").
const MAX_SLUG_WORDS = 4;

function classifyMatch(
  slugWords: string[],
  primaryWords: string[],
  aliasWordLists: string[][],
  currentSlug: string,
): RelationshipType | null {
  if (slugWords.length === 0 || slugWords.length > MAX_SLUG_WORDS) return null;
  if (slugWords.join(" ") === primaryWords.join(" ")) return "primary";
  if (aliasWordLists.some((alias) => alias.join(" ") === slugWords.join(" "))) return "alias";
  if (isOtherCanonicalPrefix(slugWords, currentSlug)) return null;
  if (endsWithSequence(slugWords, primaryWords)) return "specialized";
  if (aliasWordLists.some((alias) => alias.length > 0 && endsWithSequence(slugWords, alias))) return "specialized";
  return null;
}

async function matchSystem(
  system: DesignSystem,
  candidateUrls: string[],
): Promise<{ relationships: Relationship[]; matchedComponentIds: Set<string> }> {
  const relationships: Relationship[] = [];
  const matchedComponentIds = new Set<string>();

  for (const component of componentsCatalog) {
    const primaryWords = tokenize(component.name);
    const aliasWordLists = (component.searchTerms ?? []).map(tokenize);

    const byName = new Map<string, { url: string; relationshipType: RelationshipType }>();
    for (const url of candidateUrls) {
      const slugWords = tokenize(slugFromUrl(url));
      const relationshipType = classifyMatch(slugWords, primaryWords, aliasWordLists, component.slug);
      if (!relationshipType) continue;
      const displayName = titleCaseWords(slugWords);
      if (!byName.has(displayName)) byName.set(displayName, { url, relationshipType });
    }

    for (const [matchedComponentName, match] of byName) {
      const verified = await verifyUrl(match.url);
      relationships.push({
        canonicalComponentId: component.slug,
        canonicalComponentName: component.name,
        systemId: system.id,
        systemName: system.name,
        matchedComponentName,
        componentUrl: match.url,
        relationshipType: match.relationshipType,
        verified,
        verificationMethod: verified ? "http-200" : "unchecked",
      });
      matchedComponentIds.add(component.slug);
    }
  }

  return { relationships, matchedComponentIds };
}

const FAILURES_PATH = path.join(process.cwd(), "scripts", "output", "component-crawl-failures.json");
const DISTRIBUTION_PATH = path.join(process.cwd(), "scripts", "output", "component-name-distribution.json");

function buildNameDistribution(relationships: Relationship[]) {
  const byComponent = new Map<string, { canonicalName: string; names: Map<string, { relationshipType: RelationshipType; systems: Set<string> }> }>();

  for (const rel of relationships) {
    let entry = byComponent.get(rel.canonicalComponentId);
    if (!entry) {
      entry = { canonicalName: rel.canonicalComponentName, names: new Map() };
      byComponent.set(rel.canonicalComponentId, entry);
    }
    let nameEntry = entry.names.get(rel.matchedComponentName);
    if (!nameEntry) {
      nameEntry = { relationshipType: rel.relationshipType, systems: new Set() };
      entry.names.set(rel.matchedComponentName, nameEntry);
    }
    nameEntry.systems.add(rel.systemId);
  }

  const distribution: Record<string, unknown> = {};
  for (const [componentId, entry] of byComponent) {
    const allSystems = new Set<string>();
    for (const { systems } of entry.names.values()) systems.forEach((s) => allSystems.add(s));

    const names = Array.from(entry.names.entries())
      .filter(([, { relationshipType }]) => relationshipType !== "specialized")
      .map(([name, { relationshipType, systems }]) => ({ name, relationshipType, systems: systems.size }))
      .sort((a, b) => b.systems - a.systems);

    distribution[componentId] = {
      canonicalName: entry.canonicalName,
      systemCoverage: allSystems.size,
      implementationCount: names.reduce((sum, n) => sum + n.systems, 0),
      names,
    };
  }
  return distribution;
}

// A tab of a component page, like /button/button-code. Its slug ends in "code"
// or "api", so it would otherwise match the Code or API component.
const TAB_PAGE = /\/([^/]+)\/\1-(code|api|a11y|accessibility|changelog|usage|design|examples|props)\/?$/;

async function main() {
  // --system a,b rebuilds only those systems and keeps every other link as is.
  const { values } = parseArgs({ options: { system: { type: "string" } } });
  const only = values.system?.split(",");
  const catalog = getCatalog();
  const unknown = only?.filter((id) => !catalog.some((system) => system.id === id)) ?? [];
  if (unknown.length > 0) throw new Error(`Unknown system: ${unknown.join(", ")}`);
  const systems = only ? catalog.filter((system) => only.includes(system.id)) : catalog;
  const relationships: Relationship[] = [];
  const failures: UnmatchedSystem[] = [];
  const previousLinks = new Map<string, Relationship[]>();
  if (only) {
    const previous = JSON.parse(await readFile(OUTPUT_PATH, "utf8")) as { relationships: Relationship[] };
    relationships.push(...previous.relationships.filter((r) => !only.includes(r.systemId)));
    for (const r of previous.relationships) {
      if (only.includes(r.systemId)) previousLinks.set(r.systemId, [...(previousLinks.get(r.systemId) ?? []), r]);
    }
    const previousFailures = await readFile(FAILURES_PATH, "utf8").then(JSON.parse, () => ({ failures: [] })) as { failures: UnmatchedSystem[] };
    failures.push(...previousFailures.failures.filter((f) => !only.includes(f.systemId)));
  }

  for (const system of systems) {
    console.log(`Crawling ${system.id}...`);
    try {
      const rule = SITES[system.id];
      const { candidates: allCandidates, diagnostics } = await collectCandidateUrls(rule?.docsUrl ?? system.site_url);
      const candidates = allCandidates.filter((url) => isAllowed(url, rule) && !TAB_PAGE.test(new URL(url).pathname));
      const { relationships: found } = await matchSystem(system, candidates);
      // Finding nothing where there used to be links means the crawl or its rule
      // is wrong, not that the system lost every component.
      const kept = previousLinks.get(system.id);
      if (found.length === 0 && kept) {
        console.warn(`${system.id}: found no links, keeping the previous ${kept.length}`);
        relationships.push(...kept);
        continue;
      }
      relationships.push(...found);
      if (found.length === 0) {
        const status: "zero-results" | "failed" = candidates.length === 0 ? "failed" : "zero-results";
        failures.push({
          systemId: system.id,
          systemName: system.name,
          baseUrl: system.site_url,
          status,
          reason: classifyFailure(diagnostics, candidates.length > 0, Boolean(system.github_repo)),
          notes: candidates.length === 0
            ? "No sitemap, robots.txt sitemap, or component-index path returned usable content."
            : `Found ${candidates.length} candidate URLs but none matched a canonical component name or alias.`,
        });
      }
    } catch (err) {
      failures.push({
        systemId: system.id, systemName: system.name, baseUrl: system.site_url,
        status: "failed", reason: "unknown", notes: (err as Error).message,
      });
    }
    await new Promise((resolve) => setTimeout(resolve, DELAY_BETWEEN_SYSTEMS_MS));
  }

  const catalogOrder = new Map(catalog.map((system, index) => [system.id, index]));
  relationships.sort((a, b) => (catalogOrder.get(a.systemId) ?? 0) - (catalogOrder.get(b.systemId) ?? 0));

  const output = {
    generatedAt: new Date().toISOString(),
    totals: {
      systemsTotal: catalog.length,
      systemsWithAtLeastOneVerifiedComponentUrl: new Set(relationships.map((r) => r.systemId)).size,
      systemsWithZeroMatches: failures.length,
      componentsCanonical: componentsCatalog.length,
      relationshipsFound: relationships.length,
      relationshipsVerified: relationships.filter((r) => r.verified).length,
    },
    relationships,
  };

  const failuresByReason: Record<string, number> = {};
  for (const failure of failures) failuresByReason[failure.reason] = (failuresByReason[failure.reason] ?? 0) + 1;

  const distribution = buildNameDistribution(relationships);

  await writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2) + "\n");
  await writeFile(FAILURES_PATH, JSON.stringify({ generatedAt: output.generatedAt, failuresByReason, failures }, null, 2) + "\n");
  await writeFile(DISTRIBUTION_PATH, JSON.stringify(distribution, null, 2) + "\n");
  console.log(`Wrote ${OUTPUT_PATH}`);
  console.log(`Wrote ${FAILURES_PATH}`);
  console.log(`Wrote ${DISTRIBUTION_PATH}`);
  console.log(output.totals);
  console.log(failuresByReason);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
