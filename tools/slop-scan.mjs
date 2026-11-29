#!/usr/bin/env node
// slop-scan: finds the typical "AI-generated design" tells in front-end code.
// Zero dependencies. Node 18+.
//
//   node slop-scan.mjs [paths...] [--strict] [--json] [--max N]
//
//   --strict   exit code 1 if any BLOCKER is found (use in CI / hooks)
//   --json     machine-readable output
//   --max N    show at most N examples per rule (default 3)
//
// Silence an intentional choice by putting "slop-ignore" on the same line
// (e.g. /* slop-ignore: concept needs Inter for the airport signage */).

import { readFileSync, statSync, readdirSync } from "node:fs";
import { join, extname, relative } from "node:path";

const EXT = new Set([".html", ".htm", ".css", ".scss", ".sass", ".less", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".vue", ".svelte", ".astro", ".mdx"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".nuxt", ".svelte-kit", "out", "coverage", ".turbo", ".vercel", "vendor"]);
const MAX_FILE = 3 * 1024 * 1024;
const FONT_CTX = /font-family|fontFamily|fonts\.googleapis|next\/font|@fontsource|font-\[|fontsource|typekit|--font/i;

// severity: B = BLOCKER, M = MAJOR, m = MINOR
const RULES = [
  // ---- typography
  { id: "font-generic", sev: "B", ctx: FONT_CTX, re: /\b(Inter|Roboto|Arial|Open[ +]Sans|Lato)\b/,
    msg: "Generic default typeface", fix: "Choose a face from the subject's vernacular (see moves.md > Typography)" },
  { id: "font-overused", sev: "M", ctx: FONT_CTX, re: /\b(Space[ +]Grotesk|Poppins|Montserrat|DM[ +]Sans|Plus[ +]Jakarta|Manrope|Outfit|Nunito|Satoshi|General[ +]Sans|Clash[ +]Display|Cabinet[ +]Grotesk|Switzer|Instrument[ +]Serif|Playfair[ +]Display|Fraunces|Syne|Geist)\b/,
    msg: "Overused 'AI-tasteful' typeface", fix: "Dig further; pick the third font that comes to mind, not the first" },
  { id: "font-system-first", sev: "M", re: /font-family\s*:\s*(system-ui|-apple-system|ui-sans-serif|sans-serif)\b/i,
    msg: "System font as the primary face", fix: "Fine for tool chrome; for the design itself choose a face with intent" },
  { id: "gradient-text", sev: "M", re: /bg-clip-text|-webkit-text-fill-color\s*:\s*transparent|background-clip\s*:\s*text/i,
    msg: "Gradient/clipped text", fix: "Solid ink. Clip text only with a real material texture, never a colour gradient" },

  // ---- colour & surface
  { id: "ai-purple-gradient", sev: "B", re: /#667eea|#764ba2/i,
    msg: "The canonical 'AI purple' gradient", fix: "Derive the palette from a material/photo of the subject" },
  { id: "tw-gradient-purple", sev: "B", re: /\b(from|via|to)-(indigo|violet|purple|fuchsia|pink|blue)-\d{2,3}\b/,
    msg: "Tailwind purple/blue/pink gradient", fix: "Remove; use named concept colours" },
  { id: "tw-default-hex", sev: "B", re: /#(6366f1|4f46e5|818cf8|8b5cf6|7c3aed|a855f7|9333ea|3b82f6|2563eb|ec4899|d946ef)\b/i,
    msg: "Tailwind default palette hex used as brand colour", fix: "Custom colours named by material and role" },
  { id: "tw-default-utility", sev: "M", re: /\b(bg|text|border|ring|shadow|fill|stroke)-(indigo|violet|purple)-\d{2,3}\b/,
    msg: "Default indigo/violet/purple utility", fix: "Map to your own tokens" },
  { id: "slate-dark", sev: "M", re: /#(0f172a|020617|09090b|18181b|111827|030712)\b|\bbg-(slate|zinc|gray|neutral)-9[05]0\b/i,
    msg: "Default slate/zinc dark mode", fix: "A dark with temperature and a reason (ink, soot, deep water)" },
  { id: "second-wave-palette", sev: "M", re: /#(f4f1ea|faf7f2|f5f0e8|f7f3ec|d97757|c2410c|e07a5f)\b/i,
    msg: "Second-wave 'tasteful AI' cream/terracotta", fix: "Commit to a concept-derived palette, often more colour" },
  { id: "glass", sev: "M", re: /backdrop-blur|backdrop-filter\s*:\s*blur/i,
    msg: "Glassmorphism", fix: "Opaque materials with real edges, unless glass IS the concept" },
  { id: "blobs", sev: "M", re: /\bblur-3xl\b|filter\s*:\s*blur\(\s*([4-9]\d|\d{3,})px/i,
    msg: "Big blurred background blobs", fix: "A background that is the concept, or a confident flat field" },
  { id: "glow", sev: "M", re: /box-shadow\s*:[^;]*\b0(px)?\s+0(px)?\s+([4-9]\d|\d{3,})px|shadow-(indigo|violet|purple|blue|pink)-\d+/i,
    msg: "Decorative glow", fix: "Light from the concept (a lamp, a screen) or none" },
  { id: "hairlines", sev: "m", re: /border-(white|black)\/(5|10)\b/,
    msg: "Hairline-everywhere borders", fix: "Draw lines only where the concept draws lines" },

  // ---- layout & components
  { id: "three-col", sev: "m", re: /\b(md:|lg:)?grid-cols-3\b/,
    msg: "Three-column grid (the 'three feature cards' pattern?)", fix: "One idea told big, a list, a diagram, a demo" },
  { id: "eyebrow", sev: "M", re: /uppercase[^"'`]{0,80}tracking-(widest|wider|\[0?\.\d+em\])|tracking-(widest|wider|\[0?\.\d+em\])[^"'`]{0,80}uppercase/,
    msg: "Tracked uppercase eyebrow label", fix: "Remove, or one label system with a real job" },
  { id: "numbered-sections", sev: "m", re: />\s*0[1-9]\s*(\/|\.|—|–)?\s*</,
    msg: "01/02/03 section numbering", fix: "Number only real sequences" },
  { id: "arrow-links", sev: "m", re: /(→|↗|&rarr;|&#8594;)\s*<\//,
    msg: "Arrow glyph welded to links", fix: "Underline, or the concept's own pointer" },
  { id: "icon-lib", sev: "m", re: /from\s+['"](lucide-react|@heroicons\/react[^'"]*|react-icons[^'"]*)['"]/,
    msg: "Default icon library", fix: "Fewer icons; custom glyphs or a customised set" },
  { id: "emoji-heading", sev: "B", re: /<(h[1-4]|button|li)[^>]*>[^<]*\p{Extended_Pictographic}/u,
    msg: "Emoji used as heading/icon decoration", fix: "Delete, or real illustration" },

  // ---- motion
  { id: "fade-up", sev: "M", re: /initial=\{\{\s*opacity:\s*0\s*,\s*y:|whileInView|data-aos=|fade-?up|animate-fade-in-up/i,
    msg: "Generic fade-up-on-scroll", fix: "One orchestrated entrance; motion with the concept's physics" },
  { id: "deco-anim", sev: "m", re: /\banimate-(pulse|bounce|ping)\b/,
    msg: "Decorative looping animation", fix: "Motion only for state, attention or character" },

  // ---- copy
  { id: "slop-words", sev: "B", copy: true, re: /\b(empower(s|ing)?|unlock (your|the|new)|leverag(e|ing) (the|our|your)|seamless(ly)?|supercharg(e|ed)|revolutioni[sz]e|elevate (your|the)|effortless(ly)?|cutting-edge|next-gen(eration)?|game-?changer|unleash|reimagine)\b/i,
    msg: "Marketing filler vocabulary", fix: "Concrete verbs and specific claims" },
  { id: "generic-cta", sev: "M", re: />\s*(Get Started|Learn More|Start for free|Book a demo)\s*</i,
    msg: "Generic CTA label", fix: "Say what happens: 'Track my first parcel'" },
  { id: "placeholder", sev: "B", copy: true, re: /\b(Acme( Inc| Corp)?|TechCorp|Lorem ipsum|John Doe|Jane Doe|Sarah J\.)/,
    msg: "Placeholder brand/person/text", fix: "Plausible, specific content" },
  { id: "fake-stats", sev: "M", copy: true, re: /\b\d{1,3}(,\d{3})+\+(?=\s*[A-Za-z])|\b\d+(\.\d)?[kKmM]\+(?=\s*(users|customers|teams|developers|companies|creators))|\b99\.9+%/,
    msg: "Round 'social proof' number", fix: "Real, sourced numbers or nothing" },
];

// file-level rules
const FILE_RULES = [
  { id: "uniform-radius", sev: "M", test: (t) => (t.match(/\brounded-(xl|2xl|3xl)\b/g) || []).length >= 8,
    msg: "Same large radius on everything (rounded-xl/2xl ≥ 8×)", fix: "Shape language derived from the concept" },
  { id: "uniform-shadow", sev: "m", test: (t) => (t.match(/\bshadow-(md|lg|xl|2xl)\b/g) || []).length >= 6,
    msg: "Same soft shadow everywhere", fix: "Depth hierarchy from the material, or flat with edges" },
  { id: "no-reduced-motion", sev: "m",
    test: (t, f) => /\.(css|scss|html?)$/i.test(f) && /@keyframes|animation\s*:/.test(t) && !/prefers-reduced-motion/.test(t),
    msg: "Animations without prefers-reduced-motion", fix: "Add a reduced-motion media query" },
];

const SEV_NAME = { B: "BLOCKER", M: "MAJOR", m: "MINOR" };
const SEV_COST = { B: 15, M: 6, m: 2 };

function parseArgs(argv) {
  const o = { paths: [], strict: false, json: false, max: 3 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--strict") o.strict = true;
    else if (a === "--json") o.json = true;
    else if (a === "--max") o.max = parseInt(argv[++i], 10) || 3;
    else if (a === "-h" || a === "--help") { console.log(readFileSync(new URL(import.meta.url)).toString().split("\n").slice(1, 13).join("\n")); process.exit(0); }
    else o.paths.push(a);
  }
  if (!o.paths.length) o.paths.push(".");
  return o;
}

function* walk(p, explicit) {
  let st;
  try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) {
      if (SKIP_DIRS.has(e) || e.startsWith(".")) continue;
      yield* walk(join(p, e), false);
    }
  } else if (st.isFile() && (explicit || EXT.has(extname(p).toLowerCase())) && (explicit || st.size <= MAX_FILE)) {
    yield p;
  }
}

function snippet(line, idx) {
  if (line.length <= 140) return line.trim();
  const s = Math.max(0, idx - 60);
  return (s > 0 ? "…" : "") + line.slice(s, s + 140).trim() + "…";
}

const opts = parseArgs(process.argv.slice(2));
const findings = new Map(); // id -> {rule, hits:[]}
let files = 0;

function add(rule, file, line, text) {
  if (!findings.has(rule.id)) findings.set(rule.id, { rule, hits: [] });
  findings.get(rule.id).hits.push({ file, line, text });
}

for (const root of opts.paths) {
  for (const f of walk(root, true)) {
    let text;
    try { text = readFileSync(f, "utf8"); } catch { continue; }
    files++;
    const rel = relative(process.cwd(), f) || f;
    const lines = text.split(/\r?\n/);
    lines.forEach((ln, i) => {
      if (ln.includes("slop-ignore")) return;
      for (const r of RULES) {
        if (r.ctx && !r.ctx.test(ln)) continue;
        if (r.copy && ln.length > 1500) continue; // minified bundles: copy rules are noise there
        const m = r.re.exec(ln);
        if (m) add(r, rel, i + 1, snippet(ln, m.index));
      }
    });
    for (const r of FILE_RULES) if (!text.includes("slop-ignore-file") && r.test(text, f)) add(r, rel, 0, "");
  }
}

const list = [...findings.values()].sort((a, b) => SEV_COST[b.rule.sev] - SEV_COST[a.rule.sev] || b.hits.length - a.hits.length);
const counts = { B: 0, M: 0, m: 0 };
for (const { rule } of list) counts[rule.sev]++;
const score = Math.max(0, 100 - list.reduce((s, { rule }) => s + SEV_COST[rule.sev], 0));

if (opts.json) {
  console.log(JSON.stringify({ files, score, counts: { blocker: counts.B, major: counts.M, minor: counts.m },
    findings: list.map(({ rule, hits }) => ({ id: rule.id, severity: SEV_NAME[rule.sev], message: rule.msg, fix: rule.fix, count: hits.length, hits })) }, null, 2));
} else {
  const c = process.stdout.isTTY ? { B: "\x1b[31m", M: "\x1b[33m", m: "\x1b[36m", d: "\x1b[2m", r: "\x1b[0m", b: "\x1b[1m" } : { B: "", M: "", m: "", d: "", r: "", b: "" };
  console.log(`${c.b}slop-scan${c.r}  ${files} file(s)\n`);
  if (!list.length) console.log("No tells found. Now check the concept: scanners can't detect a missing idea.\n");
  for (const { rule, hits } of list) {
    console.log(`${c[rule.sev]}${SEV_NAME[rule.sev].padEnd(7)}${c.r} ${c.b}${rule.msg}${c.r} ${c.d}[${rule.id}] ×${hits.length}${c.r}`);
    console.log(`        → ${rule.fix}`);
    for (const h of hits.slice(0, opts.max)) console.log(`${c.d}        ${h.file}${h.line ? ":" + h.line : ""}${h.text ? "  " + h.text : ""}${c.r}`);
    if (hits.length > opts.max) console.log(`${c.d}        … ${hits.length - opts.max} more${c.r}`);
  }
  console.log(`\n${c.b}Slop score: ${score}/100${c.r}  (${counts.B} blocker, ${counts.M} major, ${counts.m} minor rule(s) triggered)`);
  console.log(`${c.d}100 = no known tells. A high score is necessary, not sufficient: the design still needs a concept.${c.r}`);
}
process.exit(opts.strict && counts.B > 0 ? 1 : 0);
