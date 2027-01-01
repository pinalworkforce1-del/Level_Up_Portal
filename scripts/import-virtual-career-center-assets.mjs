import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, "scripts/virtual-career-center-assets.json"), "utf8"));
const destination = join(root, "public/virtual-career-center");
function matches(path, item) {
  if (!existsSync(path)) return false;
  const bytes = readFileSync(path);
  return bytes.length === item.bytes && createHash("sha1")
    .update("blob " + bytes.length + "\0").update(bytes).digest("hex") === item.sha;
}
let missing = manifest.files.filter(item => !matches(join(destination, item.path), item));
if (!missing.length) {
  console.log("Virtual Career Center: all " + manifest.files.length + " source assets verified.");
  process.exit(0);
}
const localSource = process.env.VCC_BOOST_SOURCE;
const temp = localSource ? null : mkdtempSync(join(tmpdir(), "levelup-vcc-"));
const checkout = localSource ? resolve(localSource) : temp;
try {
  if (temp) {
    const git = args => execFileSync("git", ["-C", temp, ...args], {
      stdio: "inherit", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" }
    });
    git(["init", "-q"]);
    git(["fetch", "--depth=1", "--no-tags", manifest.source, manifest.revision]);
    git(["checkout", "--detach", "FETCH_HEAD"]);
  }
  for (const item of missing) {
    const source = join(checkout, "public", item.path);
    if (!matches(source, item)) throw new Error("Missing or changed BOOST source asset: " + item.path);
    const target = join(destination, item.path);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
    if (!matches(target, item)) throw new Error("Level Up asset copy failed verification: " + item.path);
  }
  console.log("Virtual Career Center: copied and verified " + missing.length + " pinned BOOST assets.");
} finally {
  if (temp) rmSync(temp, { recursive: true, force: true });
}
