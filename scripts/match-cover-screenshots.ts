import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import validationJson from "./output/component-url-validation.json";

// Manually curated cover screenshots live here (note: literal space in the
// folder name, matches how the user's been dropping files in via Finder).
const COVER_DIR = path.join(process.cwd(), "public", "screenshots", "components cover");
const RESULT_PATH = path.join(process.cwd(), "scripts", "output", "cover-screenshot-matches.json");

const STOPWORDS = new Set(["design", "system", "the"]);

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word.length > 0 && !STOPWORDS.has(word));
}

// Two words match if equal, one prefixes the other (>=4 chars, catches
// float/floating), or one contains the other (catches astro+uxds vs
// "astrouxds" written as a single filename token). Cross-canonical-component
// collisions (e.g. "Form" vs "forma36") are handled upstream by matching the
// system first and stripping its words out before this runs on component names.
function wordsMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  if (a.length >= 4 && b.includes(a)) return true;
  if (b.length >= 4 && a.includes(b)) return true;
  return false;
}

// Scored from the candidate's side: how many of the candidate's words are
// backed by the filename, and how many aren't (e.g. "push"/"float" only
// belong to the specialized variant, so they penalize the plain "Button"
// candidate when absent from the filename and vice versa).
function score(fileWords: string[], candidateWords: string[]): { matched: number; penalty: number; combined: number } {
  const matched = candidateWords.filter((cw) => fileWords.some((fw) => wordsMatch(fw, cw))).length;
  const penalty = candidateWords.length - matched;
  return { matched, penalty, combined: matched * 100 - penalty };
}

type Relationship = {
  canonicalComponentId: string;
  systemId: string;
  systemName: string;
  matchedComponentName: string;
};

type Match = {
  file: string;
  systemId: string;
  systemName: string;
  matchedComponentName: string;
  canonicalComponentId: string;
  score: number;
};

async function main() {
  const relationships = (validationJson as { relationships: Relationship[] }).relationships;
  const files = (await readdir(COVER_DIR)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));

  const systemIds = Array.from(new Set(relationships.map((r) => r.systemId)));
  const systemNameById = new Map(relationships.map((r) => [r.systemId, r.systemName]));

  const matches: Match[] = [];
  const unmatched: Array<{ file: string; reason: string }> = [];

  for (const file of files) {
    const stem = file.replace(/\.(png|jpe?g|webp)$/i, "");
    const fileWords = wordsOf(stem);

    // Stage 1: identify the system from the filename, using only
    // systemId/systemName words. Matching this in isolation first stops a
    // component name elsewhere in the dataset (e.g. "Form") from
    // coincidentally prefix-matching a filename's system fragment
    // (e.g. "forma36").
    let bestSystem: { systemId: string; combined: number } | null = null;
    let secondBestSystemCombined = -Infinity;
    for (const systemId of systemIds) {
      const candidateWords = wordsOf(`${systemId} ${systemNameById.get(systemId)}`);
      const s = score(fileWords, candidateWords);
      if (!bestSystem || s.combined > bestSystem.combined) {
        secondBestSystemCombined = bestSystem?.combined ?? -Infinity;
        bestSystem = { systemId, combined: s.combined };
      } else if (s.combined > secondBestSystemCombined) {
        secondBestSystemCombined = s.combined;
      }
    }

    if (!bestSystem || bestSystem.combined <= 0) {
      unmatched.push({ file, reason: "no system identified in filename" });
      continue;
    }
    if (bestSystem.combined - secondBestSystemCombined < 1) {
      unmatched.push({ file, reason: "ambiguous: two systems equally match the filename" });
      continue;
    }

    // Stage 2: within that system, match the component. Drop whichever
    // filename words the system's own name accounted for, so the leftover
    // words (usually just the component name) decide the match.
    const systemWords = wordsOf(`${bestSystem.systemId} ${systemNameById.get(bestSystem.systemId)}`);
    const remainingFileWords = fileWords.filter((fw) => !systemWords.some((sw) => wordsMatch(fw, sw)));
    const componentFileWords = remainingFileWords.length > 0 ? remainingFileWords : fileWords;

    const candidates = relationships.filter((r) => r.systemId === bestSystem.systemId);
    let best: { rel: Relationship; combined: number; matched: number } | null = null;
    let secondBestCombined = -Infinity;
    for (const rel of candidates) {
      const candidateWords = wordsOf(rel.matchedComponentName);
      const s = score(componentFileWords, candidateWords);
      if (!best || s.combined > best.combined) {
        secondBestCombined = best?.combined ?? -Infinity;
        best = { rel, combined: s.combined, matched: s.matched };
      } else if (s.combined > secondBestCombined) {
        secondBestCombined = s.combined;
      }
    }

    if (!best || best.matched < 1) {
      unmatched.push({ file, reason: `system "${bestSystem.systemId}" identified, but no component name matched` });
      continue;
    }
    if (best.combined - secondBestCombined < 1) {
      unmatched.push({ file, reason: `ambiguous: two components on "${bestSystem.systemId}" equally match the filename` });
      continue;
    }

    matches.push({
      file,
      systemId: best.rel.systemId,
      systemName: best.rel.systemName,
      matchedComponentName: best.rel.matchedComponentName,
      canonicalComponentId: best.rel.canonicalComponentId,
      score: best.matched,
    });
  }

  await writeFile(RESULT_PATH, JSON.stringify({ matches, unmatched }, null, 2) + "\n");
  console.log(`Matched: ${matches.length}/${files.length}`);
  for (const m of matches) console.log(`  ${m.file} -> ${m.systemId} / ${m.matchedComponentName} (score ${m.score})`);
  if (unmatched.length > 0) {
    console.log(`Unmatched (${unmatched.length}):`);
    for (const u of unmatched) console.log(`  ${u.file}: ${u.reason}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
