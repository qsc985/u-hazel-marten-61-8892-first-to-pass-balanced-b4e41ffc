// Balanced brackets checker (program/v1).
//
// Reads the single <id>.in file in /input and writes /output/<id>.out with
// one "true"/"false" line per input line: a line is balanced iff its
// bracket characters ( ) [ ] { } nest properly under stack discipline;
// every other character is ignored.
//
// Everything is done on raw bytes. The six bracket bytes and LF are ASCII
// and can never occur inside a multibyte UTF-8 sequence, so scanning the
// Buffer directly is both fast and immune to look-alike separators
// (VT, FF, U+0085, U+2028, U+2029, NUL, BOM) — those bytes are simply
// ordinary line content. A line ends at LF only; nothing is trimmed, and
// empty lines (including a final empty line, i.e. the file ending in two
// LFs) are balanced.

const fs = require("fs");
const path = require("path");

const LF = 10; // \n
const OPEN_PAREN = 40; // (
const CLOSE_PAREN = 41; // )
const OPEN_BRACKET = 91; // [
const CLOSE_BRACKET = 93; // ]
const OPEN_BRACE = 123; // {
const CLOSE_BRACE = 125; // }

// For each closing bracket byte, the opening bracket byte it must match.
const MATCHING_OPENER = new Int16Array(128).fill(-1);
MATCHING_OPENER[CLOSE_PAREN] = OPEN_PAREN;
MATCHING_OPENER[CLOSE_BRACKET] = OPEN_BRACKET;
MATCHING_OPENER[CLOSE_BRACE] = OPEN_BRACE;

function main() {
  const inputDir = "/input";
  const outputDir = "/output";

  const entries = fs.readdirSync(inputDir);
  const inputName = entries.find((name) => name.endsWith(".in"));
  if (!inputName) {
    throw new Error("no .in file found in /input");
  }
  const outputName = inputName.slice(0, -".in".length) + ".out";

  const data = fs.readFileSync(path.join(inputDir, inputName));

  // Stack of opening-bracket bytes for the current line. A line holds at
  // most 40,000 brackets, so this capacity is plenty; it still grows on
  // demand rather than trusting the limit blindly.
  let stack = new Uint8Array(40064);
  let depth = 0;
  let balanced = true;

  const out = [];

  for (let i = 0; i < data.length; i++) {
    const b = data[i];

    if (b === LF) {
      // End of a line: settle it and reset for the next one. The file
      // ends with a trailing LF, so the final line is settled here too;
      // a file ending in two LFs yields a final empty (balanced) line.
      out.push(balanced && depth === 0 ? "true\n" : "false\n");
      depth = 0;
      balanced = true;
      continue;
    }

    if (!balanced) {
      // This line is already known unbalanced; only the next LF matters.
      continue;
    }

    if (b === OPEN_PAREN || b === OPEN_BRACKET || b === OPEN_BRACE) {
      if (depth === stack.length) {
        const grown = new Uint8Array(stack.length * 2);
        grown.set(stack);
        stack = grown;
      }
      stack[depth++] = b;
    } else if (b === CLOSE_PAREN || b === CLOSE_BRACKET || b === CLOSE_BRACE) {
      if (depth === 0 || stack[depth - 1] !== MATCHING_OPENER[b]) {
        balanced = false;
      } else {
        depth--;
      }
    }
    // Any other byte is ignored content.
  }

  // The spec guarantees a trailing LF, so every line is settled inside
  // the loop above. If a file ever arrived without one, settle the final
  // unterminated line here instead of silently dropping it.
  if (data.length > 0 && data[data.length - 1] !== LF) {
    out.push(balanced && depth === 0 ? "true\n" : "false\n");
  }

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, outputName), out.join(""));
}

main();
