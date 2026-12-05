// news-image-20261205 — writes the entry image to the output directory.
//
// The image itself ships in this repository as entry.png (a front-page
// collage summing up Saturday 5 December 2026). This program copies it
// byte for byte, so every run writes exactly the same file: no network,
// no randomness, no timestamps anywhere in the output.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_NAME = "entry.png";
const OUTPUT_NAME = "entry.png";
// The gate refuses any image over 1 MiB.
const MAX_BYTES = 1_048_576;

function repoRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function outputDir(): string {
  // The harness runs with MAKEFUN_OUTPUT_DIR set; /output is the default.
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function imageKind(bytes: Uint8Array): "PNG" | "JPEG" | null {
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && pngMagic.every((v, i) => bytes[i] === v)) {
    return "PNG";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "JPEG";
  }
  return null;
}

function main(): void {
  const source = join(repoRoot(), SOURCE_NAME);
  const bytes = readFileSync(source);
  const kind = imageKind(bytes);
  if (kind === null) {
    throw new Error(`${SOURCE_NAME} is neither a PNG nor a JPEG`);
  }
  if (bytes.length > MAX_BYTES) {
    throw new Error(`${SOURCE_NAME} is ${bytes.length} bytes, over the 1 MiB cap`);
  }
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, OUTPUT_NAME);
  copyFileSync(source, target);
  // Prove the copy is exact: read it back and compare every byte, so a
  // truncated or altered write fails loudly instead of shipping silently.
  const back = readFileSync(target);
  if (back.length !== bytes.length || !back.equals(bytes)) {
    throw new Error(`${target} does not match ${SOURCE_NAME} after copying`);
  }
  const written = statSync(target);
  console.log(`wrote ${target}: ${kind}, ${written.size} bytes`);
}

main();
