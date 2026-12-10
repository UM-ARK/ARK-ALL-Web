const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const standaloneDir = path.join(repoRoot, ".next", "standalone");
const serverEntry = path.join(standaloneDir, "server.js");
const sourcePublicDir = path.join(repoRoot, "public");
const sourceStaticDir = path.join(repoRoot, ".next", "static");
const targetPublicDir = path.join(standaloneDir, "public");
const targetStaticDir = path.join(standaloneDir, ".next", "static");

if (!fs.existsSync(serverEntry)) {
  console.error(
    `Missing ${serverEntry}. Ensure next.config.js sets output: "standalone" and run next build first.`
  );
  process.exit(1);
}

if (!fs.existsSync(sourceStaticDir)) {
  console.error(`Missing ${sourceStaticDir}. Run next build first.`);
  process.exit(1);
}

fs.rmSync(targetPublicDir, { recursive: true, force: true });
fs.cpSync(sourcePublicDir, targetPublicDir, { recursive: true });

fs.rmSync(targetStaticDir, { recursive: true, force: true });
fs.mkdirSync(path.dirname(targetStaticDir), { recursive: true });
fs.cpSync(sourceStaticDir, targetStaticDir, { recursive: true });

console.log("Prepared Next.js standalone assets in .next/standalone/");
