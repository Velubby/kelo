import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error("Usage: node scripts/set-version.mjs <x.y.z>");
  process.exit(1);
}

function updateJson(path) {
  const json = JSON.parse(readFileSync(path, "utf8"));
  json.version = version;
  writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
}

updateJson("package.json");
updateJson("src-tauri/tauri.conf.json");

const cargoPath = "src-tauri/Cargo.toml";
const cargo = readFileSync(cargoPath, "utf8");
const nextCargo = cargo.replace(
  /^(\[package\][\s\S]*?^version\s*=\s*)"[^"]+"/m,
  `$1"${version}"`,
);
if (nextCargo === cargo && !cargo.includes(`version = "${version}"`)) {
  console.error("Could not find the Cargo package version.");
  process.exit(1);
}
writeFileSync(cargoPath, nextCargo);

const mainPath = "src/main.ts";
const main = readFileSync(mainPath, "utf8");
const nextMain = main.replace(/let appVersion = "[^"]+"/, `let appVersion = "${version}"`);
if (nextMain === main && !main.includes(`let appVersion = "${version}"`)) {
  console.error("Could not find the appVersion fallback in src/main.ts.");
  process.exit(1);
}
writeFileSync(mainPath, nextMain);

console.log(`Version set to ${version}. Run cargo check to refresh Cargo.lock.`);
