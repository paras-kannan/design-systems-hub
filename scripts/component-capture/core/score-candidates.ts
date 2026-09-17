import type { Candidate, CandidateBase, CaptureAdapter, Confidence, ReviewStatus } from "./types";

export function summarizeCandidate(candidate: Candidate, index?: number) {
  return {
    id: index === undefined ? undefined : `candidate-${index + 1}`,
    text: candidate.text || candidate.ariaLabel || candidate.tagName.toLowerCase(),
    tagName: candidate.tagName,
    role: candidate.role,
    ariaLabel: candidate.ariaLabel,
    componentTagName: candidate.componentTagName,
    classNames: candidate.classNames,
    score: candidate.score,
    nearbyHeading: candidate.nearbyHeading,
    demoRegionId: candidate.demoRegionId,
    demoRegionHeading: candidate.demoRegionHeading,
    insideDemoRegion: candidate.insideDemoRegion,
    targetContextScore: candidate.targetContextScore,
    exclusionReason: candidate.exclusionReason,
    chromeEvidence: candidate.chromeEvidence,
    boundingBox: candidate.box ? { x: Math.round(candidate.box.x), y: Math.round(candidate.box.y), width: Math.round(candidate.box.width), height: Math.round(candidate.box.height) } : null,
    rejectionReasons: candidate.rejectionReasons,
  };
}

export function confidenceFor(score: number): Confidence {
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export function reviewStatusFor(confidence: Confidence | null, validImage: boolean): ReviewStatus {
  if (!validImage) return "rejected";
  if (confidence === "low" || !confidence) return "needs-review";
  return "auto-approved";
}

export function scoreCandidate(candidate: CandidateBase, adapter?: CaptureAdapter): { score: number; rejectionReasons: string[] } {
  if (!candidate.eligible) {
    return { score: -100, rejectionReasons: [candidate.exclusionReason ?? "not-component-context"] };
  }

  const MAX_PLAUSIBLE_BUTTON_WIDTH = 360;
  const MAX_PLAUSIBLE_BUTTON_HEIGHT = 110;
  // A box this big is a card/section wrapper around a button, not the
  // button itself - real buttons don't get this large. Hard-reject rather
  // than just penalize, since a large enough text-match bonus could
  // otherwise still let a wrapper win.
  if (candidate.box && (candidate.box.width > MAX_PLAUSIBLE_BUTTON_WIDTH || candidate.box.height > MAX_PLAUSIBLE_BUTTON_HEIGHT)) {
    return { score: -100, rejectionReasons: ["implausible-button-size-likely-wrapper"] };
  }

  let score = candidate.demoIndex === 0 ? 15 : Math.max(0, 10 - candidate.demoIndex);
  const rejectionReasons: string[] = [];
  const text = (candidate.text || candidate.ariaLabel).trim();
  const normalized = text.toLowerCase();
  const heading = candidate.nearbyHeading?.toLowerCase() ?? "";

  if (/^button$/i.test(text)) score += 40;
  if (/primary/i.test(text)) score += 35;
  if (/default/i.test(text)) score += 30;
  if (/^(submit|continue|save|confirm|click me!?|get started)$/i.test(text)) score += 10;
  if (/basic/i.test(heading)) score += 20;
  if (/default/i.test(heading)) score += 20;
  if (/primary/i.test(heading)) score += 15;
  if (text.length >= 2) score += 10;
  if (candidate.visible) score += 10;
  if (candidate.box && candidate.box.width >= 40 && candidate.box.height >= 24) score += 10;
  // Real buttons cluster in a narrow size band; this backstops the hard
  // reject above by preferring plausibly-button-sized boxes over larger
  // ones that still snuck under the hard-reject ceiling.
  if (candidate.box && candidate.box.width <= 200 && candidate.box.height <= 56) score += 10;
  // Tiebreaks a genuine <button>/input/[role=button] over a class-matched
  // div styled to look like one, when both otherwise score similarly.
  if (candidate.isNativeInteractive) score += 12;

  if (candidate.demoType.includes("storybook")) score += 8;
  if (candidate.demoType.includes("heading")) score += 8;
  if (candidate.demoType === "main-content-fallback") score -= 8;

  const penalties: Array<[RegExp, number, string]> = [
    [/back to top/i, 80, "back-to-top"],
    [/copy/i, 50, "copy-control"],
    [/cookie|privacy/i, 50, "cookie-control"],
    [/design mode/i, 40, "design-mode-control"],
    [/view fullscreen|fullscreen/i, 40, "fullscreen-control"],
    [/close/i, 40, "close-control"],
    [/dark mode|light mode|theme/i, 40, "theme-control"],
    [/loading/i, 25, "loading-state"],
    [/danger|destructive|delete|remove/i, 25, "destructive-state"],
    [/large|small|medium/i, 8, "size-variant"],
  ];

  if (candidate.insideChrome) {
    score -= 50;
    rejectionReasons.push(...candidate.chromeEvidence);
  }
  if (candidate.disabled) {
    score -= 30;
    rejectionReasons.push("disabled");
  }
  if (!candidate.visible) {
    score -= 50;
    rejectionReasons.push("not-visible");
  }
  if (!candidate.box || candidate.box.width < 40 || candidate.box.height < 24) {
    score -= 20;
    rejectionReasons.push("unreasonable-dimensions");
  }
  if (text.length < 2) {
    score -= 30;
    rejectionReasons.push("icon-only-or-unlabelled");
  }
  for (const [pattern, penalty, reason] of penalties) {
    if (pattern.test(normalized)) {
      score -= penalty;
      rejectionReasons.push(reason);
    }
  }

  return adapter?.transformCandidateScore?.({ ...candidate, score, rejectionReasons }, score, rejectionReasons) ?? { score, rejectionReasons };
}

export function selectBestCandidate(candidates: Candidate[]) {
  const ranked = candidates.sort((a, b) => b.score - a.score || a.demoIndex - b.demoIndex || a.candidateIndex - b.candidateIndex);
  const valid = ranked.find((candidate) =>
    candidate.eligible &&
    candidate.visible &&
    candidate.box &&
    candidate.box.width >= 40 &&
    candidate.box.height >= 24 &&
    !candidate.insideChrome &&
    candidate.rejectionReasons.length === 0,
  ) ?? ranked.find((candidate) =>
    candidate.eligible &&
    candidate.visible &&
    candidate.box &&
    !candidate.insideChrome &&
    candidate.score >= 70 &&
    candidate.rejectionReasons.length === 1 &&
    candidate.rejectionReasons[0] === "unreasonable-dimensions",
  ) ?? ranked.find((candidate) =>
    candidate.eligible &&
    candidate.visible &&
    candidate.box &&
    candidate.box.width >= 40 &&
    candidate.box.height >= 24 &&
    !candidate.insideChrome &&
    !candidate.rejectionReasons.includes("back-to-top"),
  );

  return { ranked, valid: valid ?? null };
}
