#!/usr/bin/env node
// Génère le README du profil GitHub et toutes ses images SVG, en spt-gruvbox.
// Les projets viennent de SB'Labs (projects.js) : une seule source à tenir à jour.
//
//   node tools/build.js [chemin/vers/projects.js]
//
// Par défaut : ../SBLabs/projects.js (le dossier SB'Labs à côté de celui-ci)

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC = process.argv[2] || path.join(ROOT, "..", "SBLabs", "projects.js");
const USER = "rootatsblowfr";
const LABS = "https://labs.sblow.fr";

// Projets SB'Labs qu'on ne montre pas sur le profil (trop perso).
const SKIP = new Set(["hass-mi5"]);

// ─── palette spt-gruvbox ───
const C = {
  bg0h: "#1d2021", bg: "#282828", bg1: "#3c3836", bg2: "#504945",
  fg: "#ebdbb2", fg4: "#a89984", gray: "#928374",
  red: "#fb4934", green: "#b8bb26", yellow: "#fabd2f", blue: "#83a598",
  purple: "#d3869b", aqua: "#8ec07c", orange: "#fe8019",
};
const FONT = "'JetBrains Mono','Fira Code',Consolas,'DejaVu Sans Mono',monospace";

const STATUS = {
  stable:       { label: "STABLE",       color: C.green,  flag: "--stable" },
  experimental: { label: "EXPÉRIMENTAL", color: C.yellow, flag: "--experimental" },
  planned:      { label: "PRÉVU",        color: C.blue,   flag: "--planned" },
  archived:     { label: "ARCHIVÉ",      color: C.gray,   flag: "--archived" },
};

// ─── helpers ───
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const svg = (w, h, body, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>\n` +
  `<style>text{font-family:${FONT};white-space:pre}</style>\n${body}\n</svg>\n`;
const write = (rel, content) => {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
};
function wrap(text, max, lines) {
  const words = String(text).split(/\s+/);
  const out = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length <= max) cur = (cur + " " + w).trim();
    else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = out[lines - 1].slice(0, max - 3).replace(/\s+\S*$/, "") + "...";
  }
  return out;
}

// ─── chargement de SB'Labs ───
global.window = {};
require(path.resolve(SRC));
// Pas de mention « auto-hébergé » sur le profil.
const ALL = window.SBLABS_PROJECTS.filter((p) => !SKIP.has(p.id))
  .map((p) => ({ ...p, tagline: p.tagline.replace(/\s*auto-hébergée?s?/gi, "") }));
const byStatus = (s) => ALL.filter((p) => p.status === s);

// ─── en-tête ───
function header() {
  const W = 1000, H = 280;
  const line = "root@sblow.fr:~$ ./sb --music --office --chat --shield";
  const n = line.length, cw = 10;
  return svg(W, H, `
<style>
  .type{animation:type 3.2s steps(${n}) .4s backwards}
  @keyframes type{from{width:0}to{width:${(n * cw).toFixed(0)}px}}
  .cur{animation:blink 1s steps(1) infinite}
  @keyframes blink{50%{opacity:0}}
</style>
<rect width="${W}" height="${H}" fill="${C.bg0h}"/>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${C.bg1}" stroke-width="2"/>
<text x="80" y="150" font-size="112" font-weight="800" fill="${C.red}">SBlow</text>
<text x="74" y="144" font-size="112" font-weight="800" fill="${C.yellow}">SBlow</text>
<rect x="470" y="70" width="6" height="86" fill="${C.bg2}"/>
<text x="500" y="98" font-size="22" fill="${C.fg}">dev, du PCB au serveur</text>
<text x="500" y="130" font-size="22" fill="${C.fg4}">l'écosystème <tspan fill="${C.yellow}">SB'</tspan></text>
<text x="500" y="152" font-size="14" fill="${C.gray}">${ALL.length} projets sur labs.sblow.fr</text>
<clipPath id="c"><rect class="type" x="80" y="196" height="30" width="${(n * cw).toFixed(0)}"/></clipPath>
<g clip-path="url(#c)"><text x="80" y="218" font-size="16" fill="${C.aqua}">root@sblow.fr<tspan fill="${C.fg}">:</tspan><tspan fill="${C.blue}">~</tspan><tspan fill="${C.fg}">$ ./sb</tspan><tspan fill="${C.orange}"> --music --office --chat --shield</tspan><tspan class="cur" fill="${C.yellow}"> █</tspan></text></g>`);
}

// ─── séparateur ───
function divider() {
  const W = 1000, H = 10;
  return svg(W, H, `<rect x="0" y="4" width="${W}" height="2" fill="${C.bg1}"/>`, ` preserveAspectRatio="none"`);
}

// ─── titre de section ───
function title(cmd, color, right = "") {
  const W = 1000, H = 60;
  return svg(W, H, `
<rect width="${W}" height="${H}" fill="${C.bg0h}"/>
<rect x="0" y="0" width="10" height="${H}" fill="${color}"/>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${C.bg1}" stroke-width="2"/>
<text x="34" y="38" font-size="22" font-weight="700" fill="${color}">$ <tspan fill="${C.fg}">${esc(cmd)}</tspan></text>
<text x="${W - 30}" y="38" font-size="15" text-anchor="end" fill="${C.fg4}">${esc(right)}</text>`);
}

// ─── terminal « à propos » ───
function about() {
  const W = 1000;
  const K = (k) => `<tspan fill="${C.aqua}">${k}</tspan>`;
  const S = (s) => `<tspan fill="${C.green}">"${esc(s)}"</tspan>`;
  const P = (s) => `<tspan fill="${C.fg4}">${s}</tspan>`;
  const rows = [
    `<tspan fill="${C.aqua}">root@sblow.fr</tspan>${P(":")}<tspan fill="${C.blue}">~</tspan>${P("$")} <tspan fill="${C.fg}">cat whoami.toml</tspan>`,
    `${K("pseudo")}   ${P("=")} ${S("SBlow")}`,
    `${K("role")}     ${P("=")} ${S("dev, du PCB au serveur en passant par la DS")}`,
    `${K("marque")}   ${P("=")} ${S("SB'")}  <tspan fill="${C.gray}"># Music, Office, Mail, Chat, Shield, ID...</tspan>`,
    `${K("credo")}    ${P("= [")} ${S("natif, jamais de WebView")}${P(",")} ${S("tout intégré")} ${P("]")}`,
    `${K("methode")}  ${P("=")} ${S("petites étapes, validées une par une")}`,
    `${K("theme")}    ${P("=")} ${S("spt-gruvbox")}  <tspan fill="${C.gray}"># angles droits, JetBrains Mono</tspan>`,
  ];
  const top = 56, lh = 30, H = top + rows.length * lh + 30;
  const lines = rows.map((r, i) =>
    `<text class="l" style="animation-delay:${(0.25 + i * 0.22).toFixed(2)}s" x="36" y="${top + 22 + i * lh}" font-size="17" fill="${C.fg}">${r}</text>`).join("\n");
  return svg(W, H, `
<style>.l{animation:in .3s ease backwards}@keyframes in{from{opacity:0}to{opacity:1}}</style>
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="${W}" height="36" fill="${C.bg1}"/>
<rect x="16" y="12" width="12" height="12" fill="${C.red}"/>
<rect x="36" y="12" width="12" height="12" fill="${C.yellow}"/>
<rect x="56" y="12" width="12" height="12" fill="${C.green}"/>
<text x="${W / 2}" y="24" font-size="13" text-anchor="middle" fill="${C.fg4}">~/whoami.toml</text>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${C.bg2}" stroke-width="2"/>
${lines}`);
}

// ─── carte projet ───
function card(p) {
  const W = 490, H = 180;
  const st = STATUS[p.status];
  const nameLen = p.name.length;
  const nameSize = nameLen > 22 ? 17 : 20;
  const tag = wrap(p.tagline, 52, 3);
  // puces techno
  const first = p.links && p.links[0];
  const limit = W - 20 - (first ? Math.round(first.label.length * 6.7 + 30) : 0);
  let x = 24, chips = "";
  for (const t of (p.tech || []).slice(0, 6)) {
    const w = Math.round(t.length * 6.7 + 16);
    if (x + w > limit) break;
    chips += `<rect x="${x}" y="${H - 38}" width="${w}" height="22" fill="${C.bg1}"/>` +
      `<text x="${x + w / 2}" y="${H - 23}" font-size="11" text-anchor="middle" fill="${C.aqua}">${esc(t)}</text>`;
    x += w + 6;
  }
  const lw = Math.round(st.label.length * 7.4 + 18);
  const ver = p.version ? `<tspan fill="${C.blue}" font-size="13" font-weight="400">  v${esc(p.version)}</tspan>` : "";
  const link = (p.links && p.links[0]) ? `<text x="${W - 20}" y="${H - 23}" font-size="11" text-anchor="end" fill="${C.orange}">${esc(p.links[0].label)} &gt;</text>` : "";
  return svg(W, H, `
<rect width="${W}" height="${H}" fill="${C.bg0h}"/>
<rect x="0" y="0" width="6" height="${H}" fill="${st.color}"/>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${C.bg1}" stroke-width="2"/>
<text x="24" y="38" font-size="${nameSize}" font-weight="800" fill="${C.yellow}">${esc(p.name)}${ver}</text>
<rect x="${W - 20 - lw}" y="20" width="${lw}" height="22" fill="${st.color}"/>
<text x="${W - 20 - lw / 2}" y="35" font-size="11" font-weight="700" text-anchor="middle" fill="${C.bg0h}">${st.label}</text>
<text x="24" y="60" font-size="12" fill="${C.gray}">${esc((p.category || "").toLowerCase())} / depuis ${esc(p.started || "?")}</text>
${tag.map((l, i) => `<text x="24" y="${88 + i * 19}" font-size="13.5" fill="${C.fg}">${esc(l)}</text>`).join("\n")}
${chips}
${link}`);
}

// ─── stats SB'Labs ───
function labsStats() {
  const W = 1000, H = 210;
  const counts = Object.keys(STATUS).map((s) => [s, byStatus(s).length]);
  const total = ALL.length;
  // barre empilée des états
  let x = 30, bar = "";
  const bw = W - 60;
  for (const [s, n] of counts) {
    const w = (n / total) * bw;
    bar += `<rect x="${x.toFixed(1)}" y="70" width="${w.toFixed(1)}" height="22" fill="${STATUS[s].color}"/>`;
    x += w;
  }
  const legend = counts.map(([s, n], i) =>
    `<rect x="${30 + i * 240}" y="108" width="14" height="14" fill="${STATUS[s].color}"/>` +
    `<text x="${52 + i * 240}" y="120" font-size="14" fill="${C.fg}">${STATUS[s].label.toLowerCase()} <tspan fill="${C.fg4}">${n}</tspan></text>`).join("");
  // technos les plus utilisées
  const freq = {};
  ALL.forEach((p) => (p.tech || []).forEach((t) => { freq[t] = (freq[t] || 0) + 1; }));
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
  let tx = 30, techs = "";
  top.forEach(([t, n], i) => {
    const label = `${t} x${n}`;
    const w = Math.round(label.length * 7.6 + 18);
    techs += `<rect x="${tx}" y="158" width="${w}" height="26" fill="${C.bg1}"/>` +
      `<text x="${tx + w / 2}" y="176" font-size="13" text-anchor="middle" fill="${C.aqua}">${esc(label)}</text>`;
    tx += w + 8;
  });
  return svg(W, H, `
<rect width="${W}" height="${H}" fill="${C.bg0h}"/>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${C.bg1}" stroke-width="2"/>
<text x="30" y="46" font-size="20" font-weight="800" fill="${C.yellow}">SB'Labs <tspan fill="${C.fg4}" font-size="15" font-weight="400">/ ${total} projets</tspan></text>
<text x="${W - 30}" y="46" font-size="14" text-anchor="end" fill="${C.orange}">labs.sblow.fr &gt;</text>
${bar}
${legend}
<text x="30" y="148" font-size="13" fill="${C.gray}">technos les plus utilisées</text>
${techs}`);
}

// ─── pied de page ───
function footer() {
  const W = 1000, H = 90;
  return svg(W, H, `
<rect width="${W}" height="${H}" fill="${C.bg0h}"/>
<text x="${W / 2}" y="56" font-size="18" text-anchor="middle" fill="${C.fg4}">par <tspan fill="${C.yellow}" font-weight="800">SBlow</tspan></text>`);
}

// ─── badges shields en gruvbox (navigation et liens) ───
const navBadge = (label, color, href) =>
  `<a href="${href}"><img src="https://img.shields.io/badge/${encodeURIComponent(label)}-${color.slice(1)}?style=for-the-badge&labelColor=1d2021" alt="${esc(label)}" /></a>`;
const linkBadge = (label, value, color, href, logo) =>
  `<a href="${href}"><img src="https://img.shields.io/badge/${encodeURIComponent(label).replace(/-/g, "--")}-${encodeURIComponent(value).replace(/-/g, "--")}-282828?style=for-the-badge&labelColor=${color.slice(1)}${logo ? `&logo=${logo}&logoColor=1d2021` : ""}" alt="${esc(label)}" /></a>`;

// ─── stack : grille d'icônes ───
// Icônes simple-icons gardées dans tools/icons (CC0). Sans icône : monogramme.
const STACK = [
  ["langages", C.yellow, [
    ["Node.js", "nodedotjs", C.green], ["TypeScript", "typescript", C.blue], ["C#", null, C.purple, "C#"],
    ["C++", "cplusplus", C.blue], ["C", "c", C.aqua], ["Python", "python", C.yellow],
    ["Kotlin", "kotlin", C.orange], ["Go", "go", C.aqua], ["Lua", "lua", C.blue],
  ]],
  ["frameworks", C.orange, [
    ["Bun", "bun", C.fg], [".NET", "dotnet", C.purple], ["Avalonia", "avaloniaui", C.purple],
    ["Godot", "godotengine", C.blue], ["Socket.IO", "socketdotio", C.fg], ["Express", "express", C.fg],
    ["Electron", "electron", C.aqua], ["Compose", "jetpackcompose", C.green],
  ]],
  ["infra", C.aqua, [
    ["Docker", "docker", C.blue], ["Proxmox", "proxmox", C.orange], ["Linux", "linux", C.yellow],
    ["nginx", "nginx", C.green], ["PostgreSQL", "postgresql", C.blue], ["Cloudflare", "cloudflare", C.orange],
  ]],
  ["matériel / bas niveau", C.red, [
    ["KiCad", "kicad", C.fg], ["ARM", "arm", C.aqua], ["ESP32", "espressif", C.red],
    ["DS / 3DS", null, C.red, "DS"], ["Chromium", null, C.yellow, "Cr"], ["llama.cpp", null, C.fg, "ll"],
  ]],
];

function iconPath(slug) {
  const f = path.join(__dirname, "icons", `${slug}.svg`);
  if (!slug || !fs.existsSync(f)) return null;
  return [...fs.readFileSync(f, "utf8").matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join(" ");
}

function stackSvg() {
  const W = 1000, TW = 92, TH = 96, GAP = 12, ROWH = 36 + TH + 26;
  const H = STACK.length * ROWH + 10;
  let body = `<rect width="${W}" height="${H}" fill="${C.bg0h}"/>\n` +
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${C.bg1}" stroke-width="2"/>\n`;
  STACK.forEach(([label, color, items], r) => {
    const y0 = 16 + r * ROWH;
    const rowW = items.length * TW + (items.length - 1) * GAP;
    const x0 = (W - rowW) / 2;
    body += `<text x="${x0}" y="${y0 + 18}" font-size="13" font-weight="700" fill="${color}">// ${esc(label)}</text>\n`;
    items.forEach(([name, slug, c, mono], i) => {
      const x = x0 + i * (TW + GAP), y = y0 + 30;
      body += `<rect x="${x}" y="${y}" width="${TW}" height="${TH}" fill="${C.bg}" stroke="${C.bg1}" stroke-width="2"/>`;
      const d = iconPath(slug);
      if (d) body += `<svg x="${x + TW / 2 - 20}" y="${y + 14}" width="40" height="40" viewBox="0 0 24 24"><path d="${d}" fill="${c}"/></svg>`;
      else body += `<text x="${x + TW / 2}" y="${y + 46}" font-size="26" font-weight="800" text-anchor="middle" fill="${c}">${esc(mono)}</text>`;
      body += `<text x="${x + TW / 2}" y="${y + TH - 14}" font-size="11" text-anchor="middle" fill="${C.fg}">${esc(name)}</text>\n`;
    });
  });
  return svg(W, H, body);
}

// ─── README ───
function readme() {
  const img = (src, alt, w = "100%") => `<img src="${src}" width="${w}" alt="${esc(alt)}" />`;
  const DIV = `\n<p align="center">${img("assets/divider.svg", "")}</p>\n`;
  const cardImg = (p) => {
    const i = `<img src="assets/cards/${p.id}.svg" width="49%" alt="${esc(p.name)} : ${esc(p.tagline)}" />`;
    return `<a href="${p.links && p.links[0] ? p.links[0].url : `${LABS}/#${p.id}`}">${i}</a>`;
  };
  const section = (s) => {
    const list = byStatus(s);
    if (!list.length) return "";
    const st = STATUS[s];
    return `<a name="${s}"></a>\n<p align="center">${img(`assets/titles/${s}.svg`, `ls ~/sblabs ${st.flag}`)}</p>\n\n` +
      `<p align="center">\n${list.map(cardImg).join("\n")}\n</p>\n`;
  };

  return `<!-- Généré par tools/build.js depuis SB'Labs (projects.js). Ne pas éditer à la main. -->

<p align="center">${img("assets/header.svg", "SBlow")}</p>

<p align="center">
${navBadge("à propos", C.yellow, "#apropos")}
${navBadge("projets", C.green, "#projets")}
${navBadge("stack", C.aqua, "#stack")}
${navBadge("activité", C.red, "#activite")}
</p>

<p align="center">
${linkBadge("portfolio", "sblow.fr", C.yellow, "https://sblow.fr", "googlechrome")}
${linkBadge("SB'Labs", "labs.sblow.fr", C.green, LABS, "flask")}
${linkBadge("SB'Music", "sb-music.com", C.red, "https://sb-music.com", "applemusic")}
${linkBadge("SB'Chat", "chat.sblow.fr", C.aqua, "https://chat.sblow.fr", "socketdotio")}
${linkBadge("API", "dev.sb-music.com", C.blue, "https://dev.sb-music.com/docs", "openapiinitiative")}
</p>
${DIV}
<a name="apropos"></a>
<p align="center">${img("assets/about.svg", "whoami : SBlow, dev, du PCB au serveur. Natif, tout intégré.")}</p>
${DIV}
<a name="projets"></a>
<p align="center"><a href="${LABS}">${img("assets/sblabs-stats.svg", `SB'Labs : ${ALL.length} projets`)}</a></p>

${section("stable")}
${section("experimental")}
${section("planned")}
<details>
<summary><b>projets archivés</b></summary>
<br/>

${section("archived")}
</details>
${DIV}
<a name="stack"></a>
<p align="center">${img("assets/titles/stack.svg", "cat ~/.stack")}</p>

<p align="center">${img("assets/stack.svg", "stack : " + STACK.flatMap((g) => g[2].map((i) => i[0])).join(", "))}</p>
${DIV}
<a name="activite"></a>
<p align="center">${img("assets/titles/activity.svg", "git log --graph")}</p>

<p align="center">
<img src="https://github-readme-activity-graph.vercel.app/graph?username=${USER}&bg_color=1d2021&color=ebdbb2&title_color=fabd2f&line=fabd2f&point=fb4934&area=true&area_color=fabd2f&hide_border=true&custom_title=commits%20des%2030%20derniers%20jours" width="100%" alt="activité" />
</p>

<p align="center">
<img src="https://streak-stats.demolab.com?user=${USER}&hide_border=true&background=1d2021&stroke=3c3836&ring=fabd2f&fire=fb4934&currStreakNum=ebdbb2&sideNums=ebdbb2&currStreakLabel=fabd2f&sideLabels=a89984&dates=928374&locale=fr" width="100%" alt="série de contributions" />
</p>

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${USER}/${USER}/output/snake-dark.svg" />
  <img src="https://raw.githubusercontent.com/${USER}/${USER}/output/snake.svg" width="100%" alt="serpent des contributions" />
</picture>
</p>

<p align="center">
<img src="https://komarev.com/ghpvc/?username=${USER}&label=visites&color=fabd2f&style=for-the-badge&labelColor=1d2021" alt="visites" />
</p>

<p align="center">${img("assets/footer.svg", "par SBlow")}</p>
`;
}

// ─── écriture ───
write("assets/header.svg", header());
write("assets/divider.svg", divider());
write("assets/stack.svg", stackSvg());
write("assets/about.svg", about());
write("assets/footer.svg", footer());
write("assets/sblabs-stats.svg", labsStats());
for (const [s, st] of Object.entries(STATUS)) {
  const n = byStatus(s).length;
  write(`assets/titles/${s}.svg`, title(`ls ~/sblabs ${st.flag}`, st.color, `${n} projet${n > 1 ? "s" : ""}`));
}
write("assets/titles/stack.svg", title("cat ~/.stack", C.aqua, "ce que j'utilise"));
write("assets/titles/activity.svg", title("git log --graph", C.red, "activité GitHub"));
fs.rmSync(path.join(ROOT, "assets/cards"), { recursive: true, force: true });
ALL.forEach((p) => write(`assets/cards/${p.id}.svg`, card(p)));
write("README.md", readme());

// garde-fou typographique du profil : ni tiret cadratin ni point médian
const bad = [];
(function scan(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (f.name !== ".git") scan(p); }
    else if (/\.(svg|md)$/.test(f.name) && /[—·]/.test(fs.readFileSync(p, "utf8"))) bad.push(p);
  }
})(ROOT);
console.log(`${ALL.length} projets, ${ALL.length + 11} fichiers écrits.`);
if (bad.length) { console.error("Tiret cadratin ou point médian dans :", bad); process.exit(1); }
