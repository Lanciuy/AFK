// Helper untuk mengunduh APK Android preview terbaru dari EAS ke release/AFK.apk
// agar mudah diunggah ke GitHub Releases (link publik permanen & tidak kedaluwarsa).

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const releaseDir = path.join(rootDir, "release");
const outputApkPath = path.join(releaseDir, "AFK.apk");

const GITHUB_RELEASE_NEW_URL =
  "https://github.com/Lanciuy/AFK/releases/new?tag=v1.0.0&title=AFK%20v1.0.0";
const PERMANENT_APK_URL =
  "https://github.com/Lanciuy/AFK/releases/latest/download/AFK.apk";

async function main() {
  console.log("Mengambil build Android preview terbaru yang sudah FINISHED...");
  const rawJson = execSync(
    "npx eas-cli@latest build:list --platform android --profile preview --status finished --limit 1 --json --non-interactive",
    {
      cwd: rootDir,
      encoding: "utf8",
      shell: true,
      stdio: ["ignore", "pipe", "inherit"],
    }
  );

  const builds = JSON.parse(rawJson);
  const latest = Array.isArray(builds) ? builds[0] : null;
  if (!latest) {
    throw new Error(
      "Belum ada build Android preview berstatus FINISHED yang ditemukan di EAS."
    );
  }

  const downloadUrl =
    latest.artifacts?.buildUrl || latest.artifacts?.applicationArchiveUrl;
  if (!downloadUrl) {
    throw new Error(
      `Build ${latest.id} tidak memiliki URL artefak APK yang dapat diunduh.`
    );
  }

  const appName = latest.app?.name || "AFK";
  console.log(`Build ditemukan: ${latest.id} (App: ${appName})`);
  console.log(`Mengunduh APK ke: ${outputApkPath} ...`);

  const response = await fetch(downloadUrl);
  if (!response.ok) {
    throw new Error(`Gagal mengunduh APK (HTTP ${response.status}).`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.writeFileSync(outputApkPath, buffer);

  const sizeMb = (buffer.byteLength / (1024 * 1024)).toFixed(2);
  console.log(`\nSelesai! APK tersimpan (${sizeMb} MB):`);
  console.log(`  File   : ${outputApkPath}`);
  console.log(`  Build  : ${latest.id}`);
  console.log(`  App    : ${appName}`);
  console.log("\nLangkah unggah ke GitHub Releases (100% publik & permanen):");
  console.log(`  1. Buka   : ${GITHUB_RELEASE_NEW_URL}`);
  console.log(`  2. Drag & drop file release/AFK.apk (jangan ubah namanya!)`);
  console.log("  3. Klik 'Publish release'");
  console.log("\nURL QR Code permanen (tidak pernah kedaluwarsa):");
  console.log(`  ${PERMANENT_APK_URL}`);
}

main().catch((error) => {
  console.error("Gagal menyinkronkan APK:", error.message || error);
  process.exit(1);
});
