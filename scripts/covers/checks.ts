import type { SiteRule } from "./sites";

export function isAllowed(url: string, rule?: SiteRule): boolean {
  if (!rule?.allowPaths) return true;
  const { hostname, pathname } = new URL(url);
  if (rule.docsUrl && new URL(rule.docsUrl).hostname !== hostname) return false;
  return rule.allowPaths.some((prefix) => pathname.startsWith(prefix));
}

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const lastSegment = (url: string) => squash(new URL(url).pathname.replace(/\/$/, "").split("/").pop() ?? "");

// Guards against sites that answer 200 with a homepage, welcome page or a
// styled "not found" page instead of the component that was asked for.
export function isRightPage(page: { requested: string; final: string; title: string; headings: string[]; name: string }): boolean {
  const words = [page.title, ...page.headings];
  if (words.some((text) => /\b404\b|not found|page doesn.t exist/i.test(text))) return false;
  if (!squash(new URL(page.final).pathname).includes(lastSegment(page.requested))) return false;
  // Singular stem, so "Buttons" still names the Button page and vice versa.
  const stem = squash(page.name).replace(/s$/, "");
  return words.some((text) => squash(text).includes(stem));
}

// Longest matching rule for "User-agent: *" wins, Allow beats Disallow on ties.
export function robotsAllows(robotsTxt: string, url: string): boolean {
  const path = new URL(url).pathname;
  let applies = false;
  let inAgents = false;
  let best = { length: -1, allow: true };
  for (const line of robotsTxt.split("\n")) {
    const [, key, value] = line.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (!key) continue;
    if (/^user-agent$/i.test(key)) {
      applies = (inAgents && applies) || value === "*";
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (!applies || !value || !/^(dis)?allow$/i.test(key)) continue;
    const pattern = value.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    if (!new RegExp(`^${pattern}`).test(path)) continue;
    const allow = /^allow$/i.test(key);
    if (value.length > best.length || (value.length === best.length && allow)) best = { length: value.length, allow };
  }
  return best.allow;
}
