import { readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const version = packageJson.version;

const ref = process.env.GITHUB_REF_NAME ?? "";
if (ref.startsWith("v") && ref.slice(1) !== version) {
  console.error(`Tag ${ref} does not match package.json version ${version}.`);
  process.exit(1);
}

const changelog = readFileSync("CHANGELOG.md", "utf8");
const heading = new RegExp(`^## \\[${version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\][^\\n]*\\n`, "m");
const match = changelog.match(heading);
if (!match || match.index === undefined) {
  console.error(`CHANGELOG.md has no section for version ${version}.`);
  process.exit(1);
}

const rest = changelog.slice(match.index + match[0].length);
const nextHeading = rest.search(/^## \[/m);
const section = (nextHeading === -1 ? rest : rest.slice(0, nextHeading)).trim();

const footer = `

## Install

Download \`Kelo_${version}_x64-setup.exe\` below. It installs for the current user, so no administrator prompt is required. \`SHA256SUMS.txt\` lists the SHA-256 hash for each installer.

Existing installs can update in place from Settings > Updates. Kelo never checks automatically.

> The installer is not Authenticode-signed yet, so Windows SmartScreen may show a warning. Update packages are minisign-signed and verified before installation.

## Links

- [README](https://github.com/Velubby/kelo#readme)
- [Source](https://github.com/Velubby/kelo)
- [Changelog](https://github.com/Velubby/kelo/blob/main/CHANGELOG.md)
- [MIT License](https://github.com/Velubby/kelo/blob/main/LICENSE)`;

process.stdout.write(`${section}${footer}\n`);
