import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Page } from "playwright";
import type { ButtonSelection, Candidate, Confidence } from "./types";

const REVIEW_DIR = path.join(process.cwd(), "scripts", "output", "capture-review");
const DECISIONS_PATH = path.join(process.cwd(), "scripts", "output", "component-capture-ai-decisions.json");

export type AiDecision = {
  systemId: string;
  componentId: string;
  url: string;
  candidateSignature: string;
  selectedCandidateId: string | null;
  aiConfidence: Confidence | null;
  timestamp: string;
};

type CandidateEvidence = {
  id: string;
  text: string;
  tagName: string;
  role: string;
  ariaLabel: string;
  nearbyHeading: string | null;
  score: number;
  boundingBox: { x: number; y: number; width: number; height: number } | null;
  rejectionReasons: string[];
};

export type AiRecoveryResult = {
  aiInvoked: boolean;
  aiCacheHit: boolean;
  reviewImagePath: string | null;
  selectedCandidateId: string | null;
  aiConfidence: Confidence | null;
  selectedCandidate: Candidate | null;
  candidateSignature: string | null;
  failureReason: string | null;
};

function evidenceFor(candidate: Candidate, index: number): CandidateEvidence {
  return {
    id: `candidate-${index + 1}`,
    text: candidate.text || candidate.ariaLabel || candidate.tagName.toLowerCase(),
    tagName: candidate.tagName,
    role: candidate.role,
    ariaLabel: candidate.ariaLabel,
    nearbyHeading: candidate.nearbyHeading,
    score: candidate.score,
    boundingBox: candidate.box ? {
      x: Math.round(candidate.box.x),
      y: Math.round(candidate.box.y),
      width: Math.round(candidate.box.width),
      height: Math.round(candidate.box.height),
    } : null,
    rejectionReasons: candidate.rejectionReasons,
  };
}

export function candidateSignature(candidates: CandidateEvidence[]): string {
  return JSON.stringify(candidates.map((candidate) => ({
    text: candidate.text,
    tagName: candidate.tagName,
    role: candidate.role,
    ariaLabel: candidate.ariaLabel,
    nearbyHeading: candidate.nearbyHeading,
    score: candidate.score,
    rejectionReasons: candidate.rejectionReasons,
    box: candidate.boundingBox ? [candidate.boundingBox.width, candidate.boundingBox.height] : null,
  })));
}

async function loadDecisions(): Promise<AiDecision[]> {
  return JSON.parse(await readFile(DECISIONS_PATH, "utf8").catch(() => "[]")) as AiDecision[];
}

async function saveDecision(decision: AiDecision) {
  const decisions = await loadDecisions();
  const next = decisions.filter((item) =>
    !(item.systemId === decision.systemId && item.componentId === decision.componentId && item.url === decision.url && item.candidateSignature === decision.candidateSignature),
  );
  next.push(decision);
  await writeFile(DECISIONS_PATH, JSON.stringify(next, null, 2) + "\n");
}

async function drawAnnotatedScreenshot(page: Page, candidates: CandidateEvidence[], fileKey: string): Promise<string> {
  await mkdir(REVIEW_DIR, { recursive: true });
  const candidateBoxes = candidates
    .map((candidate) => candidate.boundingBox)
    .filter((box): box is NonNullable<typeof box> => Boolean(box));
  const union = candidateBoxes.reduce(
    (acc, box) => ({
      x: Math.min(acc.x, box.x),
      y: Math.min(acc.y, box.y),
      right: Math.max(acc.right, box.x + box.width),
      bottom: Math.max(acc.bottom, box.y + box.height),
    }),
    { x: Infinity, y: Infinity, right: 0, bottom: 0 },
  );
  const viewport = page.viewportSize() ?? { width: 1280, height: 900 };
  const padding = 80;
  const clip = {
    x: Math.max(0, union.x - padding),
    y: Math.max(0, union.y - padding),
    width: Math.min(viewport.width, union.right - union.x + padding * 2),
    height: Math.min(viewport.height, union.bottom - union.y + padding * 2),
  };
  const base = await page.screenshot({ clip, type: "png" });
  const metadata = await sharp(base).metadata();
  const width = metadata.width ?? 1280;
  const height = metadata.height ?? 900;
  const boxes = candidates
    .filter((candidate) => candidate.boundingBox)
    .map((candidate) => {
      const box = candidate.boundingBox!;
      const x = box.x - clip.x;
      const y = box.y - clip.y;
      return `
        <rect x="${x}" y="${y}" width="${box.width}" height="${box.height}" fill="none" stroke="#ff2d55" stroke-width="2"/>
        <rect x="${x}" y="${Math.max(0, y - 20)}" width="22" height="18" fill="#ff2d55"/>
        <text x="${x + 6}" y="${Math.max(14, y - 6)}" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${candidate.id.replace("candidate-", "")}</text>
      `;
    })
    .join("\n");
  const svg = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${boxes}</svg>`);
  const outPath = path.join(REVIEW_DIR, `${fileKey}.png`);
  await sharp(base).composite([{ input: svg, top: 0, left: 0 }]).png().toFile(outPath);
  return outPath;
}

async function callAiSelector(args: {
  imagePath: string;
  systemName: string;
  canonicalComponent: string;
  documentedComponentName: string;
  candidates: CandidateEvidence[];
}): Promise<{ candidateId: string | null; confidence: Confidence | null } | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const imageBase64 = await readFile(args.imagePath, "base64");
  const prompt = [
    "Which candidate best represents the default or primary implementation of the target component?",
    "",
    `Target component: ${args.canonicalComponent}`,
    `Documented component name: ${args.documentedComponentName}`,
    `Design system: ${args.systemName}`,
    "",
    "Candidate metadata:",
    JSON.stringify(args.candidates, null, 2),
    "",
    'Return only: {"candidateId":"candidate-X"|null,"confidence":"high"|"medium"|"low"}',
  ].join("\n");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_CAPTURE_MODEL ?? "gpt-4.1-mini",
      input: [{
        role: "user",
        content: [
          { type: "input_text", text: prompt },
          { type: "input_image", image_url: `data:image/png;base64,${imageBase64}` },
        ],
      }],
      text: { format: { type: "json_object" } },
    }),
  });

  if (!response.ok) return null;
  const json = await response.json() as { output_text?: string };
  const parsed = JSON.parse(json.output_text ?? "null") as { candidateId: string | null; confidence: Confidence | null } | null;
  if (!parsed || (parsed.confidence && !["high", "medium", "low"].includes(parsed.confidence))) return null;
  return parsed;
}

export async function recoverWithAi(args: {
  page: Page;
  systemId: string;
  systemName: string;
  componentId: string;
  componentUrl: string;
  documentedComponentName: string;
  selection: ButtonSelection;
}): Promise<AiRecoveryResult> {
  const candidates = args.selection.allCandidates
    .filter((candidate) => candidate.eligible && candidate.visible && candidate.box)
    .slice(0, 12);
  if (candidates.length === 0) {
    return { aiInvoked: false, aiCacheHit: false, reviewImagePath: null, selectedCandidateId: null, aiConfidence: null, selectedCandidate: null, candidateSignature: null, failureReason: "ai-no-candidates" };
  }

  const evidence = candidates.map(evidenceFor);
  const signature = candidateSignature(evidence);
  const decisions = await loadDecisions();
  const cached = decisions.find((decision) =>
    decision.systemId === args.systemId &&
    decision.componentId === args.componentId &&
    decision.url === args.componentUrl &&
    decision.candidateSignature === signature,
  );
  const reviewImagePath = await drawAnnotatedScreenshot(args.page, evidence, `${args.systemId}-${args.componentId}`);

  if (cached) {
    return {
      aiInvoked: false,
      aiCacheHit: true,
      reviewImagePath,
      selectedCandidateId: cached.selectedCandidateId,
      aiConfidence: cached.aiConfidence,
      selectedCandidate: candidates[evidence.findIndex((candidate) => candidate.id === cached.selectedCandidateId)] ?? null,
      candidateSignature: signature,
      failureReason: cached.selectedCandidateId ? null : "ai-null-selection",
    };
  }

  const decision = await callAiSelector({
    imagePath: reviewImagePath,
    systemName: args.systemName,
    canonicalComponent: args.componentId,
    documentedComponentName: args.documentedComponentName,
    candidates: evidence,
  });

  if (!decision) {
    return { aiInvoked: Boolean(process.env.OPENAI_API_KEY), aiCacheHit: false, reviewImagePath, selectedCandidateId: null, aiConfidence: null, selectedCandidate: null, candidateSignature: signature, failureReason: process.env.OPENAI_API_KEY ? "ai-call-failed" : "ai-missing-api-key" };
  }

  await saveDecision({
    systemId: args.systemId,
    componentId: args.componentId,
    url: args.componentUrl,
    candidateSignature: signature,
    selectedCandidateId: decision.candidateId,
    aiConfidence: decision.confidence,
    timestamp: new Date().toISOString(),
  });

  return {
    aiInvoked: true,
    aiCacheHit: false,
    reviewImagePath,
    selectedCandidateId: decision.candidateId,
    aiConfidence: decision.confidence,
    selectedCandidate: candidates[evidence.findIndex((candidate) => candidate.id === decision.candidateId)] ?? null,
    candidateSignature: signature,
    failureReason: decision.candidateId ? null : "ai-null-selection",
  };
}
