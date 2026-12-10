const assert = require("assert");
const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");

function parseSystemdUnit(filePath) {
  const sections = {};
  let current = null;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) return;
    if (line.startsWith("[") && line.endsWith("]")) {
      current = line.slice(1, -1);
      sections[current] = sections[current] || {};
      return;
    }
    const eq = line.indexOf("=");
    assert(current && eq > 0, `Invalid systemd syntax at ${filePath}:${index + 1}: ${rawLine}`);
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    sections[current][key] = sections[current][key] || [];
    sections[current][key].push(value);
  });

  return sections;
}

// 1. next.config.js must enable standalone output
const nextConfig = require(path.join(repoRoot, "next.config.js"));
assert.strictEqual(nextConfig.output, "standalone", 'next.config.js must keep output: "standalone"');

// 2. package.json scripts must prepare standalone assets during build
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
assert(
  pkg.scripts && pkg.scripts.build.includes("scripts/prepare-standalone.js"),
  "package.json build script must run scripts/prepare-standalone.js"
);
assert.strictEqual(
  pkg.scripts["start:standalone"],
  "node .next/standalone/server.js",
  "package.json must expose start:standalone"
);

// 3. deploy/umall-web.service contract checks
const unitPath = path.join(repoRoot, "deploy", "umall-web.service");
const unit = parseSystemdUnit(unitPath);
assert(unit.Unit && unit.Service && unit.Install, "Unit must have [Unit], [Service], [Install]");

const svc = unit.Service;
assert.deepStrictEqual(svc.User, ["umall"]);
assert.deepStrictEqual(svc.Group, ["umall"]);
assert.deepStrictEqual(svc.WorkingDirectory, ["/data/umall/ARK-ALL-Web/.next/standalone"]);
assert.deepStrictEqual(svc.KillSignal, ["SIGTERM"]);
assert.deepStrictEqual(svc.Restart, ["on-failure"]);
assert.deepStrictEqual(svc.CacheDirectory, ["umall-web"]);
assert.deepStrictEqual(svc.ProtectHome, ["true"]);
assert.deepStrictEqual(svc.ProtectSystem, ["strict"]);

const envVars = new Set(svc.Environment || []);
assert(envVars.has("NODE_ENV=production"), "Missing NODE_ENV=production");
assert(envVars.has("HOSTNAME=127.0.0.1"), "Missing HOSTNAME=127.0.0.1");
assert(envVars.has("PORT=3000"), "Missing PORT=3000");

const execStart = (svc.ExecStart || [])[0] || "";
assert(!execStart.includes("/home/"), "ExecStart must not depend on a user's ~/.nvm path");
assert(!execStart.includes("npm"), "ExecStart should invoke node directly rather than npm");
assert(
  execStart.includes("/data/umall/ARK-ALL-Web/.next/standalone/server.js"),
  "ExecStart must launch .next/standalone/server.js"
);

console.log("All ARK-ALL-Web deploy config checks passed.");
