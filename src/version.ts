import { readFileSync } from "node:fs";
import { join } from "node:path";

// Both src/ and compiled dist/ are one level below package.json.
const manifest = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8")) as { version: string };
export const VERSION = manifest.version;
