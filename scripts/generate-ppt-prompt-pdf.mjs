// Generator PDF Prompt PPT siap pakai untuk Gemini beserta aset QR Code SVG & Diagram Alur Arsitektur

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { toQR } from "toqr";

const rootDir = process.cwd();
const docsDir = path.join(rootDir, "docs");
const assetsDir = path.join(docsDir, "assets");
const htmlPath = path.join(docsDir, "prompt_ppt_gemini.html");
const pdfPath = path.join(docsDir, "Prompt_PPT_Alarm_Morning_Companion.pdf");
const qrSvgPath = path.join(assetsDir, "qr-download-apk.svg");
const flowSvgPath = path.join(assetsDir, "flow-arsitektur.svg");

const DEFAULT_APK_URL =
  "https://github.com/Lanciuy/AFK/releases/latest/download/AFK.apk";
const APK_DOWNLOAD_URL = process.argv[2]?.trim() || DEFAULT_APK_URL;
const GITHUB_URL = "https://github.com/Lanciuy/AFK";

const BROWSER_CANDIDATES = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

function findBrowserExecutable() {
  const found = BROWSER_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      "Browser Edge/Chrome untuk render PDF headless tidak ditemukan."
    );
  }
  return found;
}

function countPdfPages(pdfFilePath) {
  const raw = fs.readFileSync(pdfFilePath, "latin1");
  const matches = raw.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

// Menghasilkan SVG QR Code ISO-compliant dengan quiet zone 4 modul agar mudah dipindai kamera HP
function buildQrSvg(content, pixelSize = 260) {
  const matrix = toQR(content, 0); // ECLevel.M = 0
  const size = Math.round(Math.sqrt(matrix.length));
  if (size * size !== matrix.length || size < 21) {
    throw new Error(`Ukuran matriks QR tidak valid: ${matrix.length}`);
  }

  const quiet = 4;
  const total = size + quiet * 2;
  const pathParts = [];
  let darkCount = 0;

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (matrix[row * size + col]) {
        darkCount += 1;
        pathParts.push(`M${col + quiet},${row + quiet}h1v1h-1z`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code Unduh APK Alarm &amp; Morning Companion">
  <rect width="${total}" height="${total}" fill="#ffffff"/>
  <path d="${pathParts.join("")}" fill="#1a202c"/>
</svg>`;

  return { svg, size, darkCount, totalCells: matrix.length };
}

// Diagram arsitektur 4 lapisan (rasio lebar bersih 16:9 friendly untuk slide & lampiran PDF)
const flowArchitectureSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="360" viewBox="0 0 960 360" role="img" aria-label="Diagram Alur Arsitektur 4 Lapisan Alarm &amp; Morning Companion">
  <defs>
    <marker id="arr-plum" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
      <path d="M0,0 L0,7 L8,3.5 z" fill="#4a154b"/>
    </marker>
    <marker id="arr-red" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
      <path d="M0,0 L0,7 L8,3.5 z" fill="#e53e3e"/>
    </marker>
    <marker id="arr-green" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
      <path d="M0,0 L0,7 L8,3.5 z" fill="#10b981"/>
    </marker>
  </defs>

  <rect width="960" height="360" rx="16" fill="#f7f8fa" stroke="#e2e8f0" stroke-width="1.5"/>

  <!-- Header label bar -->
  <text x="28" y="34" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#4a154b" letter-spacing="0.8">ALUR ARSITEKTUR &amp; TEKNOLOGI — ALARM &amp; MORNING COMPANION (EXPO SDK 58)</text>

  <!-- Layer 1: Presentation -->
  <rect x="28" y="56" width="198" height="232" rx="12" fill="#4a154b"/>
  <text x="127" y="82" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#fca5a5" text-anchor="middle" letter-spacing="0.6">LAPISAN 1</text>
  <text x="127" y="102" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#ffffff" text-anchor="middle">Presentation (UI)</text>
  <line x1="52" y1="114" x2="202" y2="114" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
  <rect x="44" y="128" width="166" height="30" rx="6" fill="rgba(255,255,255,0.14)"/>
  <text x="127" y="147" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#ffffff" text-anchor="middle">Expo Router (7 Screens)</text>
  <rect x="44" y="166" width="166" height="30" rx="6" fill="rgba(255,255,255,0.14)"/>
  <text x="127" y="185" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#ffffff" text-anchor="middle">React Native 0.88.2</text>
  <rect x="44" y="204" width="166" height="30" rx="6" fill="rgba(255,255,255,0.14)"/>
  <text x="127" y="223" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#ffffff" text-anchor="middle">Reanimated 4 &amp; Theme</text>
  <rect x="44" y="242" width="166" height="30" rx="6" fill="rgba(255,255,255,0.14)"/>
  <text x="127" y="261" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#fde68a" text-anchor="middle">React Compiler + TS 6</text>

  <!-- Arrow 1 -> 2 -->
  <line x1="226" y1="172" x2="260" y2="172" stroke="#4a154b" stroke-width="2.5" marker-end="url(#arr-plum)"/>

  <!-- Layer 2: Hooks & Context -->
  <rect x="266" y="56" width="204" height="232" rx="12" fill="#ffffff" stroke="#4a154b" stroke-width="1.8"/>
  <text x="368" y="82" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#e53e3e" text-anchor="middle" letter-spacing="0.6">LAPISAN 2</text>
  <text x="368" y="102" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#1a202c" text-anchor="middle">Hooks &amp; Context</text>
  <line x1="290" y1="114" x2="446" y2="114" stroke="#e2e8f0" stroke-width="1"/>
  <rect x="282" y="128" width="172" height="28" rx="6" fill="#fff5f5" stroke="#fecaca"/>
  <text x="368" y="146" font-family="Consolas, monospace" font-size="10.5" font-weight="700" fill="#9b2c2c" text-anchor="middle">AuthContext</text>
  <rect x="282" y="162" width="172" height="28" rx="6" fill="#fff5f5" stroke="#fecaca"/>
  <text x="368" y="180" font-family="Consolas, monospace" font-size="10.5" font-weight="700" fill="#9b2c2c" text-anchor="middle">NotificationContext</text>
  <rect x="282" y="196" width="172" height="24" rx="6" fill="#edf2f7"/>
  <text x="368" y="212" font-family="Consolas, monospace" font-size="10" fill="#1a202c" text-anchor="middle">useAlarmManager</text>
  <rect x="282" y="224" width="172" height="24" rx="6" fill="#edf2f7"/>
  <text x="368" y="240" font-family="Consolas, monospace" font-size="10" fill="#1a202c" text-anchor="middle">useAlarmSimulation</text>
  <rect x="282" y="252" width="172" height="24" rx="6" fill="#edf2f7"/>
  <text x="368" y="268" font-family="Consolas, monospace" font-size="10" fill="#1a202c" text-anchor="middle">useMorningBriefing</text>

  <!-- Arrow 2 -> 3 -->
  <line x1="470" y1="172" x2="504" y2="172" stroke="#e53e3e" stroke-width="2.5" marker-end="url(#arr-red)"/>

  <!-- Layer 3: Services & Device Access -->
  <rect x="510" y="56" width="204" height="232" rx="12" fill="#0f172a"/>
  <text x="612" y="82" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#fca5a5" text-anchor="middle" letter-spacing="0.6">LAPISAN 3</text>
  <text x="612" y="102" font-family="Segoe UI, Arial, sans-serif" font-size="14.5" font-weight="800" fill="#f8fafc" text-anchor="middle">Services &amp; Expo SDK</text>
  <line x1="534" y1="114" x2="690" y2="114" stroke="#334155" stroke-width="1"/>
  <rect x="526" y="128" width="172" height="26" rx="5" fill="#1e293b" stroke="#334155"/>
  <text x="612" y="145" font-family="Consolas, monospace" font-size="10" fill="#f8fafc" text-anchor="middle">supabaseClient &amp; Repo</text>
  <rect x="526" y="159" width="172" height="26" rx="5" fill="#1e293b" stroke="#334155"/>
  <text x="612" y="176" font-family="Consolas, monospace" font-size="10" fill="#f8fafc" text-anchor="middle">briefing &amp; locationService</text>
  <rect x="526" y="190" width="172" height="26" rx="5" fill="#1e293b" stroke="#334155"/>
  <text x="612" y="207" font-family="Consolas, monospace" font-size="10" fill="#f8fafc" text-anchor="middle">sound &amp; hapticsService</text>
  <rect x="526" y="221" width="172" height="26" rx="5" fill="#1e293b" stroke="#334155"/>
  <text x="612" y="238" font-family="Consolas, monospace" font-size="10" fill="#f8fafc" text-anchor="middle">notificationService</text>
  <rect x="526" y="252" width="172" height="24" rx="5" fill="#1e293b" stroke="#ef4444"/>
  <text x="612" y="268" font-family="Consolas, monospace" font-size="9.5" fill="#fca5a5" text-anchor="middle">secureStorageAdapter (Chunk)</text>

  <!-- Arrow 3 -> 4 -->
  <line x1="714" y1="172" x2="748" y2="172" stroke="#10b981" stroke-width="2.5" marker-end="url(#arr-green)"/>

  <!-- Layer 4: Cloud & OS -->
  <rect x="754" y="56" width="178" height="232" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="1.8"/>
  <text x="843" y="82" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#047857" text-anchor="middle" letter-spacing="0.6">LAPISAN 4</text>
  <text x="843" y="102" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#064e3b" text-anchor="middle">Cloud &amp; Native OS</text>
  <line x1="774" y1="114" x2="912" y2="114" stroke="#a7f3d0" stroke-width="1"/>
  <rect x="768" y="128" width="150" height="34" rx="6" fill="#10b981"/>
  <text x="843" y="143" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="700" fill="#ffffff" text-anchor="middle">Supabase PostgreSQL</text>
  <text x="843" y="156" font-family="Segoe UI, Arial, sans-serif" font-size="9.2" fill="#ecfdf5" text-anchor="middle">Auth + RLS + B-Tree</text>
  <rect x="768" y="168" width="150" height="32" rx="6" fill="#ffffff" stroke="#10b981"/>
  <text x="843" y="182" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="700" fill="#065f46" text-anchor="middle">Open-Meteo API</text>
  <text x="843" y="194" font-family="Segoe UI, Arial, sans-serif" font-size="9" fill="#047857" text-anchor="middle">REST JSON (Timeout 10s)</text>
  <rect x="768" y="206" width="150" height="32" rx="6" fill="#ffffff" stroke="#10b981"/>
  <text x="843" y="220" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="700" fill="#065f46" text-anchor="middle">Expo Push / FCM v1</text>
  <text x="843" y="232" font-family="Segoe UI, Arial, sans-serif" font-size="9" fill="#047857" text-anchor="middle">exp.host Push API</text>
  <rect x="768" y="244" width="150" height="32" rx="6" fill="#1e293b"/>
  <text x="843" y="258" font-family="Segoe UI, Arial, sans-serif" font-size="10" font-weight="700" fill="#f8fafc" text-anchor="middle">Android alarmClock</text>
  <text x="843" y="270" font-family="Segoe UI, Arial, sans-serif" font-size="8.8" fill="#cbd5e1" text-anchor="middle">iOS Alerts + Offline WAV</text>

  <!-- Bottom ribbon -->
  <rect x="28" y="306" width="904" height="34" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
  <text x="480" y="327" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="600" fill="#4a5568" text-anchor="middle">Build &amp; Distribusi: EAS Cloud Build (Android APK Preview)  •  Validasi: TypeScript Strict + ESLint + Expo Doctor 20/20 + 12/12 Edge-Case Tests</text>
</svg>`;

const qrResult = buildQrSvg(APK_DOWNLOAD_URL, 260);
const inlineQrSvg = qrResult.svg;

fs.mkdirSync(assetsDir, { recursive: true });
fs.writeFileSync(qrSvgPath, qrResult.svg, "utf8");
fs.writeFileSync(flowSvgPath, flowArchitectureSvg, "utf8");

const heroBadgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="58" height="58" viewBox="0 0 58 58" role="img" aria-label="Logo Alarm &amp; Morning Companion">
  <rect width="58" height="58" rx="14" fill="#e53e3e"/>
  <circle cx="29" cy="31" r="14" fill="none" stroke="#ffffff" stroke-width="3.2"/>
  <path d="M29 22.5v8.5l5.5 3.5" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 18l5-4M42 18l-5-4" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M19 44l-2.5 3M39 44l2.5 3" fill="none" stroke="#fde68a" stroke-width="2.8" stroke-linecap="round"/>
</svg>`;

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Prompt Master PPT Gemini - Alarm &amp; Morning Companion</title>
  <style>
    @page {
      size: A4;
      margin: 12mm 13mm 12mm 13mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      color: #1a202c;
      line-height: 1.42;
      font-size: 9.2pt;
      margin: 0;
      padding: 0;
    }
    .page {
      page-break-after: always;
      min-height: 262mm;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .page:last-child {
      page-break-after: auto;
    }
    .hero {
      background: #4a154b;
      color: #ffffff;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .hero-icon {
      width: 58px;
      height: 58px;
      border-radius: 14px;
      border: 2px solid rgba(255,255,255,0.28);
      flex-shrink: 0;
      object-fit: cover;
      background: #ffffff;
    }
    .hero-kicker {
      font-size: 8.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #fca5a5;
      margin-bottom: 3px;
    }
    .hero h1 {
      margin: 0 0 4px 0;
      font-size: 16.5pt;
      line-height: 1.22;
      color: #ffffff;
    }
    .hero p {
      margin: 0;
      font-size: 9.4pt;
      color: #e2e8f0;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #4a154b;
      padding-bottom: 5px;
      margin-bottom: 10px;
    }
    .page-header-title {
      font-size: 8.8pt;
      font-weight: 700;
      color: #4a154b;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }
    .page-header-num {
      font-size: 8.5pt;
      font-weight: 700;
      color: #e53e3e;
    }
    h2 {
      font-size: 12.2pt;
      color: #4a154b;
      margin: 0 0 6px 0;
    }
    h3 {
      font-size: 9.8pt;
      color: #1a202c;
      margin: 6px 0 4px 0;
    }
    p {
      margin: 0 0 6px 0;
      color: #2d3748;
    }
    ul, ol {
      margin: 0 0 6px 0;
      padding-left: 16px;
    }
    li {
      margin-bottom: 3px;
    }
    code {
      font-family: Consolas, "Courier New", monospace;
      font-size: 8.2pt;
      background: #edf2f7;
      color: #9b2c2c;
      padding: 1px 3px;
      border-radius: 3px;
    }
    .prompt-box {
      border: 1.5px solid #4a154b;
      border-left: 5px solid #e53e3e;
      background: #f7f8fa;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
      page-break-inside: avoid;
    }
    .prompt-label {
      display: inline-block;
      background: #e53e3e;
      color: #ffffff;
      font-size: 7.4pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 2px 7px;
      border-radius: 10px;
      margin-bottom: 5px;
    }
    .slide-card {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #ffffff;
      margin-bottom: 9px;
      overflow: hidden;
      page-break-inside: avoid;
    }
    .slide-card-head {
      background: #4a154b;
      color: #ffffff;
      padding: 6px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 700;
      font-size: 9.6pt;
    }
    .slide-card-head .tag {
      background: rgba(255,255,255,0.18);
      color: #fde68a;
      font-size: 7.6pt;
      padding: 2px 7px;
      border-radius: 10px;
      font-weight: 700;
    }
    .slide-card-body {
      padding: 8px 12px;
    }
    .meta-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 4px;
    }
    .mini-box {
      border: 1px solid #e2e8f0;
      background: #f7f8fa;
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 8.4pt;
    }
    .mini-box-accent {
      background: #fff5f5;
      border-color: #fed7d7;
    }
    .swatch-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 6px;
      margin: 6px 0 8px 0;
    }
    .swatch {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      overflow: hidden;
      text-align: center;
      background: #ffffff;
    }
    .swatch-color {
      height: 28px;
    }
    .swatch-info {
      padding: 3px 2px;
      font-size: 7.3pt;
      line-height: 1.25;
    }
    .swatch-info strong {
      display: block;
      color: #1a202c;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 4px 0 8px 0;
      font-size: 8.3pt;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #4a154b;
      color: #ffffff;
      font-weight: 700;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .preview-demo-slide {
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      background: #f7f8fa;
      padding: 16px 20px;
      margin: 8px 0 10px 0;
      page-break-inside: avoid;
    }
    .demo-kicker {
      font-size: 7.8pt;
      font-weight: 800;
      color: #e53e3e;
      text-transform: uppercase;
      letter-spacing: 0.9px;
      margin-bottom: 3px;
    }
    .demo-title {
      font-size: 16pt;
      font-weight: 800;
      color: #4a154b;
      margin: 0 0 12px 0;
    }
    .demo-grid {
      display: flex;
      gap: 20px;
      align-items: center;
    }
    .demo-qr-col {
      text-align: center;
      flex-shrink: 0;
    }
    .demo-qr-frame {
      background: #ffffff;
      border: 2px solid #4a154b;
      border-radius: 12px;
      padding: 8px;
      display: inline-block;
      line-height: 0;
    }
    .demo-qr-frame svg {
      width: 132px;
      height: 132px;
      display: block;
    }
    .demo-qr-caption {
      font-size: 8.4pt;
      font-weight: 700;
      color: #4a154b;
      margin-top: 5px;
    }
    .demo-steps h4 {
      margin: 0 0 6px 0;
      font-size: 10.6pt;
      color: #1a202c;
    }
    .demo-steps ol {
      margin: 0;
      padding-left: 18px;
      font-size: 9pt;
      color: #2d3748;
    }
    .demo-steps li {
      margin-bottom: 5px;
    }
    .flow-embed svg {
      width: 100%;
      height: auto;
      display: block;
      margin: 4px 0 8px 0;
    }
    .tip-box {
      border: 1px solid #a7f3d0;
      background: #ecfdf5;
      border-left: 4px solid #10b981;
      border-radius: 8px;
      padding: 8px 11px;
      font-size: 8.5pt;
      color: #065f46;
      page-break-inside: avoid;
    }
    .url-mono {
      font-family: Consolas, monospace;
      font-size: 6.7pt;
      word-break: break-all;
      color: #4a5568;
      margin-top: 6px;
    }
  </style>
</head>
<body>

<!-- HALAMAN 1: MASTER PROMPT & DESIGN SYSTEM -->
<section class="page">
  <div class="hero">
    <div style="flex-shrink:0;line-height:0;">${heroBadgeSvg}</div>
    <div>
      <div class="hero-kicker">Dokumen Prompt Presentasi • Siap Diberikan ke Gemini</div>
      <h1>Blueprint &amp; Master Prompt PPT: Alarm &amp; Morning Companion</h1>
      <p>9 Slide Rasio 16:9 • Struktur sesuai tugas presentasi • Dilengkapi Sistem Visual DESIGN.md, Diagram Flow &amp; QR Unduh APK Asli</p>
    </div>
  </div>

  <div class="prompt-box">
    <div class="prompt-label">Salin / Lampirkan PDF Ini ke Gemini</div>
    <p style="margin-bottom:4px;"><strong>INSTRUKSI UTAMA (MASTER PROMPT):</strong></p>
    <p style="margin-bottom:4px;">
      Bertindaklah sebagai <em>Senior Presentation Designer</em> &amp; <em>Mobile Product Engineer</em>. Buatlah file presentasi
      <strong>PowerPoint / Google Slides sebanyak 9 slide (rasio 16:9, widescreen)</strong> dalam <strong>Bahasa Indonesia</strong>
      untuk aplikasi mobile <strong>“Alarm &amp; Morning Companion” (project_mobile)</strong> dengan mengikuti blueprint isi,
      hirarki visual, aset, dan diagram pada dokumen ini secara akurat.
    </p>
    <ul style="margin-bottom:0;">
      <li><strong>Gaya Visual:</strong> Bersih, modern, tenang, dan profesional (<em>calm, focused, reliable</em>). Hindari gradien ungu-biru neon berlebihan, terlalu banyak ikon dekoratif, atau paragraf panjang.</li>
      <li><strong>Aturan Kepadatan Teks:</strong> Maksimal <strong>4–5 poin singkat per slide</strong>, kontras warna tinggi, ruang kosong lega (<em>whitespace</em> minimal 30%), dan angka jam menggunakan <em>tabular numerals</em>.</li>
      <li><strong>Konsistensi Aset:</strong> Gunakan bingkai ponsel (<em>device mockup</em>) untuk screenshot UI, diagram alur kotak-panah rapi untuk arsitektur, serta <strong>QR Code asli</strong> dari lampiran dokumen ini pada Slide 8.</li>
      <li><strong>Output yang Diharapkan:</strong> Buat langsung deck lengkap (judul tegas, isi ringkas, visualisasi/layout rapi, dan <em>speaker notes</em> singkat Bahasa Indonesia pada tiap slide untuk memandu penyaji saat presentasi).</li>
    </ul>
  </div>

  <h2>1. Identitas Visual &amp; Palet Warna (Mengikuti <code>DESIGN.md</code>)</h2>
  <p>Wajib gunakan palet warna berikut agar tampilan PPT serasi dengan antarmuka aplikasi aslinya:</p>
  <div class="swatch-grid">
    <div class="swatch">
      <div class="swatch-color" style="background:#4a154b;"></div>
      <div class="swatch-info"><strong>Deep Plum</strong>#4a154b<br/>Header / Cover</div>
    </div>
    <div class="swatch">
      <div class="swatch-color" style="background:#e53e3e;"></div>
      <div class="swatch-info"><strong>Coral Red</strong>#e53e3e<br/>Aksen / CTA</div>
    </div>
    <div class="swatch">
      <div class="swatch-color" style="background:#10b981;"></div>
      <div class="swatch-info"><strong>Emerald</strong>#10b981<br/>Sukses / Aktif</div>
    </div>
    <div class="swatch">
      <div class="swatch-color" style="background:#f7f8fa;"></div>
      <div class="swatch-info"><strong>Off-White</strong>#f7f8fa<br/>Latar Slide</div>
    </div>
    <div class="swatch">
      <div class="swatch-color" style="background:#1a202c;"></div>
      <div class="swatch-info"><strong>Ink Text</strong>#1a202c<br/>Teks Utama</div>
    </div>
    <div class="swatch">
      <div class="swatch-color" style="background:#0f172a;"></div>
      <div class="swatch-info"><strong>Deep Slate</strong>#0f172a<br/>Slide Gelap</div>
    </div>
  </div>
  <p style="font-size:8.5pt;color:#4a5568;">
    <strong>Tipografi:</strong> Sans-Serif modern bersih (Inter / Roboto / Segoe UI). Judul slide 28–34 pt (Bold), Subjudul 14–16 pt, Isi 12–14 pt, Angka jam/statistik 32–44 pt (ExtraBold). Gunakan latar <code>#4a154b</code> atau <code>#0f172a</code> untuk Slide 1 (Cover) dan Slide 9 (Penutup), serta latar <code>#f7f8fa</code> dengan kartu putih <code>#ffffff</code> berbingkai tipis <code>#e2e8f0</code> untuk Slide 2–8.
  </p>

  <h2>2. Pemetaan Struktur Slide vs Ketentuan Tugas</h2>
  <table>
    <thead>
      <tr>
        <th style="width:9%;">Slide</th>
        <th style="width:27%;">Permintaan Tugas</th>
        <th style="width:32%;">Judul Slide yang Disarankan</th>
        <th style="width:32%;">Layout / Komponen Visual</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>1</strong></td><td>Cover / Pembuka</td><td>Alarm &amp; Morning Companion</td><td>Hero Deep Plum, ikon app, mockup HP</td></tr>
      <tr><td><strong>2</strong></td><td>Masalah &amp; Solusi</td><td>Mengapa Alarm Biasa Tidak Cukup?</td><td>Split 2 kolom (Merah vs Emerald)</td></tr>
      <tr><td><strong>3</strong></td><td>Cara Kerja (Fitur User)</td><td>Alur Penggunaan Harian (Fitur User)</td><td>Timeline horizontal 4 langkah</td></tr>
      <tr><td><strong>4</strong></td><td>Cara Kerja (Fitur Admin)</td><td>Kontrol Sistem, Notifikasi &amp; Admin Cloud</td><td>3 kartu vertikal + panel diagnostik</td></tr>
      <tr><td><strong>5</strong></td><td>Tampilan Antarmuka</td><td>Showcase Antarmuka Aplikasi</td><td>4–5 bingkai layar HP (Light &amp; Dark)</td></tr>
      <tr><td><strong>6</strong></td><td>Role-Based Access</td><td>Keamanan &amp; Role-Based Access</td><td>Diagram 3 peran + tabel hak akses</td></tr>
      <tr><td><strong>7</strong></td><td>Arsitektur &amp; Teknologi (Flow)</td><td>Arsitektur 4 Lapisan &amp; Tech Stack</td><td>Diagram flow kotak-panah horizontal</td></tr>
      <tr><td><strong>8</strong></td><td>QR Download Aplikasi</td><td>Coba Langsung di Perangkat Anda</td><td>Kiri: QR Code APK • Kanan: 4 langkah demo</td></tr>
      <tr><td><strong>9</strong></td><td>Penutup &amp; Q&amp;A</td><td>Terima Kasih — Ada Pertanyaan?</td><td>3 kesimpulan, verifikasi teknis, kontak</td></tr>
    </tbody>
  </table>

  <div class="tip-box">
    <strong>Cara Pakai Cepat di Gemini:</strong> Buka Gemini (Canvas / Google Slides / lampiran PDF) → unggah file <code>Prompt_PPT_Alarm_Morning_Companion.pdf</code> ini bersama screenshot HP aplikasi &amp; file <code>docs/assets/qr-download-apk.svg</code> → kirim pesan singkat: <em>“Buatkan file PPT lengkap 9 slide mengikuti master prompt, warna, isi tiap slide, dan aset pada PDF ini.”</em>
  </div>
</section>

<!-- HALAMAN 2: BLUEPRINT SLIDE 1-3 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Blueprint Isi &amp; Visual PPT • Alarm &amp; Morning Companion</span>
    <span class="page-header-num">Halaman 2</span>
  </div>

  <!-- SLIDE 1 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 1 — Cover / Halaman Judul</span>
      <span class="tag">Latar Gelap #4a154b</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Kicker:</strong> <code>PROYEK MOBILE • EXPO SDK 58 &amp; SUPABASE</code></p>
      <p><strong>Judul Besar:</strong> Alarm &amp; Morning Companion</p>
      <p><strong>Subjudul:</strong> Aplikasi alarm pintar berbasis cloud dengan cuaca GPS real-time, tantangan bangun adaptif, audio offline, dan notifikasi prioritas.</p>
      <div class="meta-row">
        <div class="mini-box">
          <strong>Isi Teks / Metadata (Kiri Bawah):</strong>
          <ul style="margin:3px 0 0 0;">
            <li>Disusun oleh: <em>[Nama / Kelompok / NIM]</em></li>
            <li>Mata Kuliah / Kelas: <em>[Isi Sesuai Tugas]</em></li>
            <li>Badge: React Native 0.88 • TypeScript 6 • EAS APK</li>
          </ul>
        </div>
        <div class="mini-box mini-box-accent">
          <strong>Arahan Visual &amp; Aset (Kanan):</strong>
          <ul style="margin:3px 0 0 0;">
            <li>Logo/ikon jam alarm kustom (<code>#e53e3e</code> / putih)</li>
            <li>1 mockup layar Beranda (jam <code>06:30</code> + kartu cuaca)</li>
            <li>Tanpa background ramai agar judul kontras maksimal</li>
          </ul>
        </div>
      </div>
    </div>
  </div>

  <!-- SLIDE 2 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 2 — Masalah &amp; Solusi (Berdasarkan Aplikasi Kita)</span>
      <span class="tag">Split 2 Kolom Kontras</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Slide:</strong> Mengapa Alarm Biasa Tidak Cukup?</p>
      <p><strong>Subjudul:</strong> Empat masalah umum rutinitas bangun pagi dan solusi nyata di dalam <em>Alarm &amp; Morning Companion</em>.</p>
      <table style="margin-top:6px;">
        <thead>
          <tr>
            <th style="width:48%;background:#b91c1c;">Masalah Nyata (Kolom Kiri — Aksen Coral Red)</th>
            <th style="width:52%;background:#047857;">Solusi Aplikasi Kita (Kolom Kanan — Aksen Emerald)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>1. Mudah dimatikan saat setengah sadar</strong><br/>Alarm standar cukup di-swipe lalu pengguna kembali tidur.</td>
            <td><strong>Tantangan Bangun Adaptif</strong><br/>Wajib selesaikan soal <em>Matematika</em> atau <em>Goyangkan HP</em> (<code>6×/10×/15×</code> goyangan via akselerometer) + kunci tombol Back Android.</td>
          </tr>
          <tr>
            <td><strong>2. Data alarm hilang saat ganti/reset HP</strong><br/>Jadwal hanya tersimpan lokal tanpa akun pengguna.</td>
            <td><strong>Sinkronisasi Cloud Aman (Supabase)</strong><br/>Akun tersimpan di PostgreSQL dengan <em>Row Level Security (RLS)</em> dan token terenkripsi <code>expo-secure-store</code>.</td>
          </tr>
          <tr>
            <td><strong>3. Bangun tanpa konteks kesiapan pagi</strong><br/>Harus membuka aplikasi terpisah untuk mengecek cuaca.</td>
            <td><strong>Morning Briefing &amp; Cuaca GPS Real-Time</strong><br/>Integrasi <code>expo-location</code> + Open-Meteo (9 kota + GPS) lengkap dengan saran pagi praktis otomatis.</td>
          </tr>
          <tr>
            <td><strong>4. Audio gagal saat offline / jadwal meleset</strong><br/>Stream suara putus ketika sinyal lemah di kamar tidur.</td>
            <td><strong>Audio Offline &amp; Android <code>alarmClock</code></strong><br/>Watchdog 2,5 detik otomatis beralih ke chime lokal <code>offline-alarm.wav</code> + volume fade-in bertahap.</td>
          </tr>
        </tbody>
      </table>
      <p style="font-size:8.2pt;color:#4a5568;margin:0;"><strong>Visual:</strong> Gunakan ikon sederhana X/alert merah di kiri dan check hijau di kanan; beri panah tipis menghubungkan tiap pasangan masalah→solusi.</p>
    </div>
  </div>

  <!-- SLIDE 3 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 3 — Cara Kerja Aplikasi (Fitur User)</span>
      <span class="tag">Flowchart 4 Langkah</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Slide:</strong> Bagaimana Aplikasi Bekerja untuk Pengguna?</p>
      <p><strong>Subjudul:</strong> Alur harian dari mengatur alarm hingga mencatat konsistensi bangun pagi.</p>
      <div class="meta-row" style="grid-template-columns:repeat(4,1fr);">
        <div class="mini-box">
          <strong style="color:#4a154b;">1. Masuk Akun</strong>
          <p style="margin:3px 0 0 0;">Login/Register email di Supabase. Sesi tersimpan aman dengan chunked SecureStore.</p>
        </div>
        <div class="mini-box">
          <strong style="color:#4a154b;">2. Wizard 3 Langkah</strong>
          <p style="margin:3px 0 0 0;">Atur jam &amp; label → jadwal (<code>Daily</code>, <code>Weekdays</code>, <code>Sen–Min</code>) &amp; ringtone → snooze &amp; ringkasan.</p>
        </div>
        <div class="mini-box">
          <strong style="color:#4a154b;">3. Pantau Pagi</strong>
          <p style="margin:3px 0 0 0;">Lihat <code>NextAlarmBanner</code>, filter/urut daftar, countdown tiap menit &amp; cuaca GPS.</p>
        </div>
        <div class="mini-box mini-box-accent">
          <strong style="color:#e53e3e;">4. Dering &amp; Streak</strong>
          <p style="margin:3px 0 0 0;">Alarm berbunyi + fade-in → selesaikan tantangan → <em>Wake-Up Streak</em> bertambah otomatis.</p>
        </div>
      </div>
      <div class="mini-box" style="margin-top:8px;">
        <strong>Fitur Pendukung Kenyamanan User (Badge Row di Bawah Timeline):</strong>
        Light &amp; Dark Mode persisten • Pratinjau nada dering sebelum disimpan • Tingkat kesulitan <code>Mudah / Sedang / Sulit</code> • Fallback otomatis ke Matematika bila HP tidak punya sensor gerak • Tunda (Snooze) sesuai batas frekuensi.
      </div>
    </div>
  </div>
</section>

<!-- HALAMAN 3: BLUEPRINT SLIDE 4-6 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Blueprint Isi &amp; Visual PPT • Alarm &amp; Morning Companion</span>
    <span class="page-header-num">Halaman 3</span>
  </div>

  <!-- SLIDE 4 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 4 — Cara Kerja Aplikasi (Fitur Kontrol Sistem &amp; Admin)</span>
      <span class="tag">3 Kartu Vertikal</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Slide:</strong> Fitur Kontrol Sistem, Diagnostik &amp; Administrasi Cloud</p>
      <p><strong>Subjudul:</strong> Selain fitur pengguna harian, tersedia panel pengelolaan notifikasi, preferensi perangkat, dan administrasi backend Supabase.</p>
      <div class="meta-row" style="grid-template-columns:repeat(3,1fr);">
        <div class="mini-box">
          <strong style="color:#4a154b;">A. Pusat Notifikasi (4 Tab)</strong>
          <ul style="margin:3px 0 0 0;">
            <li><strong>Lokal:</strong> uji instan, tunda 5 dtk, harian, kelola &amp; batalkan antrean.</li>
            <li><strong>Token Push:</strong> cek fisik, saluran Android MAX, ambil <code>ExponentPushToken</code>.</li>
            <li><strong>Uji Remote:</strong> kirim POST ke Expo Push API (timeout 12 dtk).</li>
            <li><strong>Log &amp; Rute:</strong> pantau event <em>Foreground / Tap / Cold-Start</em>.</li>
          </ul>
        </div>
        <div class="mini-box">
          <strong style="color:#4a154b;">B. Pengaturan &amp; Sync OS</strong>
          <ul style="margin:3px 0 0 0;">
            <li>Statistik sistem: Total Alarm, Alarm Aktif &amp; jumlah Antrean OS live.</li>
            <li>Statistik bangun: Streak hari ini, rekor terbaik, rata-rata waktu bangun.</li>
            <li>Tombol <strong>Sinkronkan Semua Alarm Aktif ke OS</strong> &amp; toggle auto-open foreground.</li>
          </ul>
        </div>
        <div class="mini-box mini-box-accent">
          <strong style="color:#9b2c2c;">C. Admin Database (Supabase)</strong>
          <ul style="margin:3px 0 0 0;">
            <li>Manajemen tabel <code>public.profiles</code> &amp; <code>public.alarms</code> via Supabase Dashboard.</li>
            <li>Trigger otomatis <code>handle_new_user()</code> saat pendaftaran akun baru.</li>
            <li>Indeks B-Tree (teruji skenario <code>seed_100k.sql</code>) untuk query &lt; 5 ms.</li>
          </ul>
        </div>
      </div>
      <p style="font-size:8.2pt;color:#4a5568;margin:6px 0 0 0;"><strong>Catatan untuk Gemini:</strong> Tegaskan dengan jujur bahwa peran “Admin” dikelola melalui <em>Supabase Dashboard &amp; Diagnostic Hub</em> (bukan halaman admin terpisah di APK end-user) agar tetap akurat dengan implementasi kode.</p>
    </div>
  </div>

  <!-- SLIDE 5 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 5 — Tampilan Antarmuka Aplikasi (UI Showcase)</span>
      <span class="tag">Mockup Ponsel Grid</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Slide:</strong> Tampilan Antarmuka Bersih &amp; Nyaman (Light &amp; Dark Mode)</p>
      <p><strong>Subjudul:</strong> Desain tenang dengan kontras tinggi, target sentuh &ge; 44 pt, dan angka jam tabular.</p>
      <div class="meta-row" style="grid-template-columns:repeat(5,1fr);">
        <div class="mini-box" style="text-align:center;">
          <strong>1. Login</strong><br/><span style="color:#718096;">Autentikasi &amp; intip sandi</span>
        </div>
        <div class="mini-box" style="text-align:center;">
          <strong>2. Beranda</strong><br/><span style="color:#718096;">Jam live, Next Banner, Cuaca GPS</span>
        </div>
        <div class="mini-box" style="text-align:center;">
          <strong>3. Wizard</strong><br/><span style="color:#718096;">Form 3 langkah + Ringtone</span>
        </div>
        <div class="mini-box mini-box-accent" style="text-align:center;">
          <strong>4. Dering</strong><br/><span style="color:#9b2c2c;">Pulse + Soal / Goyang HP</span>
        </div>
        <div class="mini-box" style="text-align:center;">
          <strong>5. Settings</strong><br/><span style="color:#718096;">Dark Mode, Streak &amp; Sync</span>
        </div>
      </div>
      <p style="font-size:8.3pt;color:#4a5568;margin:6px 0 0 0;">
        <strong>Arahan Visual:</strong> Tempatkan 4–5 bingkai smartphone berdampingan dengan label kecil di atas/bawah masing-masing layar. Beri 1 tampilan dalam <em>Dark Mode</em> (<code>#0f172a</code>) agar dual-theme langsung terlihat menonjol. Jika screenshot asli belum dilampirkan, tampilkan placeholder wireframe rapi berlabel sesuai 5 layar di atas.
      </p>
    </div>
  </div>

  <!-- SLIDE 6 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 6 — Role-Based Access Control (RBAC) &amp; Keamanan</span>
      <span class="tag">Tabel + Diagram Izin</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Slide:</strong> Pembatasan Akses Berbasis Sesi &amp; Keamanan Data</p>
      <p><strong>Subjudul:</strong> Proteksi berlapis dari tingkat navigasi aplikasi (client) hingga kebijakan database PostgreSQL (server).</p>
      <table>
        <thead>
          <tr>
            <th style="width:18%;">Peran / State</th>
            <th style="width:24%;">Mekanisme Guard</th>
            <th style="width:31%;">Akses Diizinkan</th>
            <th style="width:27%;">Akses Diblokir</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Guest</strong><br/>(<code>!session</code>)</td>
            <td><code>&lt;Stack.Protected guard={!session}&gt;</code></td>
            <td>Hanya halaman <code>/login</code> dan <code>/register</code>.</td>
            <td>Seluruh rute alarm, detail, notifikasi &amp; settings diarahkan paksa ke <code>/login</code>.</td>
          </tr>
          <tr>
            <td><strong>Authenticated User</strong><br/>(<code>session</code>)</td>
            <td>Stack guard + RLS:<br/><code>auth.uid() = user_id</code></td>
            <td>CRUD alarm milik sendiri, cuaca GPS, tantangan, pengaturan &amp; uji notifikasi lokal/push.</td>
            <td>Tidak dapat membaca, mengubah, atau menghapus data alarm milik akun lain.</td>
          </tr>
          <tr>
            <td><strong>Admin / Developer</strong><br/>(Console)</td>
            <td>Supabase Auth Role &amp; Dashboard Key</td>
            <td>Kelola skema SQL, kebijakan RLS, indeks B-Tree, monitoring 100k data, dan EAS Build/Env.</td>
            <td>Kunci <code>.env</code> tidak pernah disimpan di Git publik; diisolasi via EAS Environment.</td>
          </tr>
        </tbody>
      </table>
      <div class="mini-box">
        <strong>Alur Keamanan Tambahan:</strong> Chunked encrypted storage (<code>expo-secure-store</code>, 1.800 char/chunk) • Pembersihan cache memori &amp; jadwal notifikasi OS milik akun saat <strong>Sign Out</strong> • Cold-start deep link tertahan aman di state <code>pendingRoute</code> sampai sesi terverifikasi.
      </div>
    </div>
  </div>
</section>

<!-- HALAMAN 4: BLUEPRINT SLIDE 7-9 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Blueprint Isi &amp; Visual PPT • Alarm &amp; Morning Companion</span>
    <span class="page-header-num">Halaman 4</span>
  </div>

  <!-- SLIDE 7 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 7 — Arsitektur &amp; Teknologi (Bentuk Flow)</span>
      <span class="tag">Diagram 4 Lapisan</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Slide:</strong> Arsitektur Sistem &amp; Teknologi yang Digunakan</p>
      <p><strong>Subjudul:</strong> Pemisahan 4 lapisan bersih (<em>Clean Architecture</em>) agar mudah dirawat, cepat, dan minim bug.</p>
      <p style="margin-bottom:5px;"><strong>Instruksi Flow Diagram (Lihat Lampiran SVG di Halaman 5 &amp; <code>docs/assets/flow-arsitektur.svg</code>):</strong></p>
      <p style="font-size:8.6pt;background:#edf2f7;padding:6px 9px;border-radius:6px;margin-bottom:6px;">
        <strong>[1. Presentation UI]</strong> (Expo Router, RN 0.88.2, Reanimated 4, React Compiler) &nbsp;→&nbsp;
        <strong>[2. Hooks &amp; Context]</strong> (AuthContext, NotificationContext, useAlarmManager, useAlarmSimulation, useMorningBriefing) &nbsp;→&nbsp;
        <strong>[3. Services &amp; Expo Device Access]</strong> (location, sensors, haptics, audio, secure-store, notifications) &nbsp;→&nbsp;
        <strong>[4. Cloud &amp; Native OS]</strong> (Supabase PostgreSQL+RLS, Open-Meteo API, Expo Push / FCM v1, Android <code>alarmClock</code>)
      </p>
      <div class="meta-row">
        <div class="mini-box">
          <strong>Inti Stack (Chip Badges):</strong>
          Expo SDK 58 • React 19.3 • TypeScript 6 Strict • Expo Router • Supabase • Open-Meteo REST API
        </div>
        <div class="mini-box">
          <strong>Hardware &amp; Build:</strong>
          <code>expo-location</code> • <code>expo-sensors</code> • <code>expo-haptics</code> • <code>expo-audio</code> • <code>expo-notifications</code> • EAS Build APK
        </div>
      </div>
    </div>
  </div>

  <!-- SLIDE 8 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 8 — Live Demo &amp; QR Unduh APK (Ikuti Referensi Gambar)</span>
      <span class="tag">Layout 2 Kolom Persis</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Kicker:</strong> <span style="color:#e53e3e;font-weight:800;">LIVE DEMO &amp; UNDUH APK</span></p>
      <p><strong>Judul Besar:</strong> Coba langsung di perangkat Anda</p>
      <div class="meta-row">
        <div class="mini-box" style="text-align:center;">
          <strong>Kolom Kiri — QR Code Asli</strong>
          <ul style="text-align:left;margin:3px 0 0 0;">
            <li>Sisipkan <code>docs/assets/qr-download-apk.svg</code> dalam bingkai putih berborder <code>#4a154b</code>.</li>
            <li>Caption bawah: <strong>“Pindai untuk unduh APK”</strong></li>
            <li>Link cadangan kecil: <code>github.com/Lanciuy/AFK/releases/latest</code></li>
          </ul>
        </div>
        <div class="mini-box mini-box-accent">
          <strong>Kolom Kanan — Alur Demo Singkat (4 Langkah)</strong>
          <ol style="margin:3px 0 0 0;">
            <li>Masuk/Daftar akun dengan email aktif di aplikasi.</li>
            <li>Buat alarm via Wizard 3 langkah &amp; cek cuaca GPS.</li>
            <li>Uji bunyikan alarm lalu selesaikan tantangan <em>Matematika</em> atau <em>Goyangkan HP</em>.</li>
            <li>Cek <em>Wake-Up Streak</em>, <em>Dark Mode</em>, dan tab <em>Lokal / Log</em> di Pusat Notifikasi.</li>
          </ol>
        </div>
      </div>
      <p style="font-size:8pt;color:#718096;margin:5px 0 0 0;"><strong>Catatan Kaki Kecil (Footer):</strong> APK publik &amp; permanen via GitHub Releases (tanpa login Expo &amp; tidak kedaluwarsa).</p>
    </div>
  </div>

  <!-- SLIDE 9 -->
  <div class="slide-card">
    <div class="slide-card-head">
      <span>SLIDE 9 — Penutup &amp; Q&amp;A (Terima Kasih, Question?)</span>
      <span class="tag">Latar Gelap #0f172a</span>
    </div>
    <div class="slide-card-body">
      <p><strong>Judul Besar:</strong> Terima Kasih! Ada Pertanyaan?</p>
      <p><strong>Subjudul:</strong> <em>Alarm &amp; Morning Companion</em> — Bangun tepat waktu, siap menghadapi pagi.</p>
      <div class="meta-row">
        <div class="mini-box">
          <strong>3 Poin Kesimpulan Utama:</strong>
          <ul style="margin:3px 0 0 0;">
            <li>Tuntas mengimplementasikan seluruh cakupan <strong>Modul 1–6</strong> (Auth, CRUD Cloud, GPS, Sensor, Audio, Notifikasi).</li>
            <li>Tahan kondisi offline &amp; aman dengan isolasi <strong>Supabase RLS</strong> + <strong>SecureStore</strong>.</li>
            <li>Pengalaman pengguna bersih, responsif, dan mendukung Light/Dark Mode.</li>
          </ul>
        </div>
        <div class="mini-box mini-box-accent">
          <strong>Bukti Kualitas &amp; Kontak:</strong>
          <ul style="margin:3px 0 0 0;">
            <li><code>tsc --noEmit</code>: <strong>0 Error</strong> • <code>expo lint</code>: <strong>0 Warning</strong></li>
            <li><code>expo-doctor</code>: <strong>20/20 Pass</strong> • Tests: <strong>12/12 Pass</strong></li>
            <li>GitHub: <code>${GITHUB_URL}</code></li>
            <li>Kontak: <em>[Email / Instagram / NIM]</em></li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- HALAMAN 5: LAMPIRAN VISUAL & ASET SIAP PAKAI -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Lampiran Aset Visual Asli • Siap Dilampirkan ke Gemini</span>
    <span class="page-header-num">Halaman 5</span>
  </div>

  <h2>1. Preview Diagram Flow Arsitektur (<code>docs/assets/flow-arsitektur.svg</code>)</h2>
  <p style="font-size:8.3pt;color:#4a5568;">Gunakan diagram vektor ini secara langsung pada <strong>Slide 7</strong> atau minta Gemini menggambar ulang dengan struktur identik.</p>
  <div class="flow-embed">
    ${flowArchitectureSvg}
  </div>

  <h2>2. Preview Slide 8 — Live Demo &amp; QR Code Unduh APK (Scannable)</h2>
  <div class="preview-demo-slide">
    <div class="demo-kicker">LIVE DEMO &amp; UNDUH APK</div>
    <div class="demo-title">Coba langsung di perangkat Anda</div>
    <div class="demo-grid">
      <div class="demo-qr-col">
        <div class="demo-qr-frame">
          ${inlineQrSvg}
        </div>
        <div class="demo-qr-caption">Pindai untuk unduh APK</div>
      </div>
      <div class="demo-steps">
        <h4>Alur demo singkat</h4>
        <ol>
          <li>Masuk/Daftar akun dengan email aktif di aplikasi</li>
          <li>Buat alarm lewat Wizard 3 langkah &amp; cek cuaca GPS</li>
          <li>Uji dering lalu selesaikan tantangan Matematika atau Goyangkan HP</li>
          <li>Cek Wake-Up Streak, Dark Mode &amp; Pusat Notifikasi</li>
        </ol>
        <div class="url-mono">Target QR: ${APK_DOWNLOAD_URL}</div>
      </div>
    </div>
  </div>

  <h2>3. Daftar Aset Proyek &amp; Rekomendasi Screenshot untuk Gemini</h2>
  <table>
    <thead>
      <tr>
        <th style="width:33%;">Lokasi File / Aset</th>
        <th style="width:19%;">Dipakai di Slide</th>
        <th style="width:48%;">Keterangan &amp; Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>docs/assets/qr-download-apk.svg</code></td>
        <td>Slide 8</td>
        <td>QR Code vektor asli ke link GitHub Releases permanen &amp; publik (<code>${qrResult.size}×${qrResult.size}</code> modul, EC-M, tanpa login &amp; tidak kedaluwarsa).</td>
      </tr>
      <tr>
        <td><code>docs/assets/flow-arsitektur.svg</code></td>
        <td>Slide 7</td>
        <td>Diagram arsitektur 4 lapisan vektor (960×360 px) sesuai palet <code>DESIGN.md</code>.</td>
      </tr>
      <tr>
        <td><code>assets/images/icon.png</code></td>
        <td>Slide 1 &amp; 9</td>
        <td>Ikon proyek bawaan Expo (disarankan pakai ikon alarm kustom bernuansa <code>#e53e3e</code> / <code>#4a154b</code> untuk cover slide).</td>
      </tr>
      <tr>
        <td><code>Screenshot HP (opsional, disarankan)</code></td>
        <td>Slide 1 &amp; 5</td>
        <td>Ambil 5 tangkapan layar dari APK yang baru di-install: <strong>(1) Login</strong>, <strong>(2) Beranda + Cuaca GPS</strong>, <strong>(3) Wizard 3 Langkah</strong>, <strong>(4) Layar Dering + Tantangan</strong>, <strong>(5) Settings Dark Mode</strong>.</td>
      </tr>
    </tbody>
  </table>

  <div class="tip-box">
    <strong>Cara Update APK Tanpa Ganti QR Code:</strong> Setiap selesai build baru di EAS, jalankan <code>node scripts/sync-latest-apk.mjs</code> untuk mengunduh ke <code>release/AFK.apk</code>, lalu unggah file tersebut ke <strong>GitHub Releases</strong> (tag baru / replace aset <code>AFK.apk</code>). Karena QR memakai URL <code>/releases/latest/download/AFK.apk</code>, <strong>QR Code di PPT tetap sama selamanya &amp; tidak pernah kedaluwarsa</strong>.
  </div>
</section>

</body>
</html>`;

fs.writeFileSync(htmlPath, htmlContent, "utf8");

const browserExe = findBrowserExecutable();
const fileUrl = pathToFileURL(htmlPath).href;

execFileSync(
  browserExe,
  [
    "--headless",
    "--disable-gpu",
    "--no-pdf-header-footer",
    `--print-to-pdf=${pdfPath}`,
    fileUrl,
  ],
  { stdio: "inherit" }
);

const pageCount = countPdfPages(pdfPath);
console.log(`Generated QR SVG: ${qrSvgPath} (${qrResult.size}x${qrResult.size}, ${qrResult.darkCount}/${qrResult.totalCells} dark modules)`);
console.log(`Generated Flow SVG: ${flowSvgPath}`);
console.log(`Generated PDF: ${pdfPath}`);
console.log(`Page count: ${pageCount}`);
