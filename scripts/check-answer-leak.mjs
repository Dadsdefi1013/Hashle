// Scans everything a browser can download from a production build and fails if any
// secret answer information is in it. Run after `npm run build`:
//   npm run check:leak
//
// What it looks for:
//  1. The answer list itself (any 3 answers in a row, the way the bundler would write them)
//  2. The ANSWER_SALT secret (from your env) and the dev salt
//  3. Server-only code markers (answer shuffling and ticket signing)
//
// Note: every answer is also a valid guess, so single words DO appear in the browser's
// alphabetical guess list. That's expected and safe; the secret is WHICH word is today's.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.argv.includes("--dir")
  ? process.argv[process.argv.indexOf("--dir") + 1]
  : ".next";

if (!existsSync(root)) {
  console.error(`No build found at ${root}. Run "npm run build" first.`);
  process.exit(2);
}

// Files a browser can receive: client bundles + prerendered HTML/RSC payloads.
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(js|mjs|css|html|rsc|json|txt)$/.test(name)) out.push(p);
  }
  return out;
}
const files = [
  ...walk(join(root, "static")),
  ...walk(join(root, "server", "app")).filter((f) => /\.(html|rsc)$/.test(f)),
];

const answersSrc = readFileSync(
  new URL("../lib/words/answers.ts", import.meta.url),
  "utf8",
);
const answers = [...answersSrc.matchAll(/"([A-Z]{5})"/g)].map((m) => m[1]);
const answerSrc = readFileSync(new URL("../lib/answer.ts", import.meta.url), "utf8");
const devSalt = /DEV_SALT = "([^"]+)"/.exec(answerSrc)?.[1];

const needles = [];
for (let i = 0; i + 2 < answers.length; i++) {
  const trio = answers.slice(i, i + 3);
  needles.push({
    what: `answer list (${trio.join(", ")})`,
    text: `"${trio.join('","')}"`,
  });
  needles.push({
    what: `answer list (${trio.join(", ")})`,
    text: `"${trio.join('", "')}"`,
  });
}
if (devSalt) needles.push({ what: "dev salt", text: devSalt });
if (process.env.ANSWER_SALT)
  needles.push({ what: "ANSWER_SALT secret", text: process.env.ANSWER_SALT });
needles.push({ what: "answer shuffle code", text: "cycle:" });
needles.push({ what: "ticket signing code", text: "hashle-ticket-v1" });

let leaks = 0;
for (const file of files) {
  const body = readFileSync(file, "utf8");
  for (const n of needles) {
    if (body.includes(n.text)) {
      console.error(`LEAK: ${n.what} found in ${file}`);
      leaks++;
      break;
    }
  }
}

if (answers.length < 365) {
  console.error(`Could not read the answer list (found ${answers.length} words).`);
  process.exit(2);
}

if (leaks) {
  console.error(`\n${leaks} file(s) leak answer information to the browser.`);
  process.exit(1);
}
console.log(
  `OK: scanned ${files.length} browser-facing files. No answer list, salt, or server-only code found.`,
);
