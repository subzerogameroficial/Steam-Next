import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
for (const [entry, outfile] of [
  ["src/main.ts", "library.js"],
  ["src/friends/main.ts", "friends.js"],
  ["src/theme/main.css", "library.css"],
  ["src/friends/friends.css", "friends.css"],
]) {
  await build({
    absWorkingDir: project,
    entryPoints: [entry],
    outfile: "theme/" + outfile,
    bundle: true,
    format: "esm",
    target: "chrome126",
    charset: "utf8",
    legalComments: "none",
    logLevel: "warning",
  });
}
const sha256 = {};
const { version } = JSON.parse(await readFile(resolve(project, "theme/skin.json"), "utf8"));
for (const file of ["skin.json", "library.css", "library.js", "friends.css", "friends.js"]) {
  sha256[file] = createHash("sha256")
    .update(await readFile(resolve(project, "theme", file)))
    .digest("hex");
}
await writeFile(
  resolve(project, "theme/manifest.json"),
  JSON.stringify({ id: "steam-next-library", version, sha256 }, null, 2) + "\n",
);
