/* Just enough C# to read the tables and calls in the source of Elite Insights. */

const CLOSING = { "(": ")", "[": "]", "{": "}" };

/** The index of the next character that is not inside a string */
function skipString(text, index) {
  const quote = text[index];
  for (index++; index < text.length && text[index] !== quote; index++) {
    if (text[index] === "\\") index++;
  }
  return index + 1;
}

export function stripComments(text) {
  let result = "";
  for (let index = 0; index < text.length; ) {
    if (text[index] === '"') {
      const end = skipString(text, index);
      result += text.slice(index, end);
      index = end;
    } else if (text.startsWith("//", index)) {
      while (index < text.length && text[index] !== "\n") index++;
    } else if (text.startsWith("/*", index)) {
      index = text.indexOf("*/", index) + 2;
    } else {
      result += text[index++];
    }
  }
  return result;
}

/** The index of the bracket that closes the one at the given index */
export function findClosing(text, open) {
  const stack = [CLOSING[text[open]]];
  for (let index = open + 1; index < text.length; index++) {
    const character = text[index];
    if (character === '"') index = skipString(text, index) - 1;
    else if (character in CLOSING) stack.push(CLOSING[character]);
    else if (character === stack.at(-1)) {
      stack.pop();
      if (stack.length === 0) return index;
    }
  }
  return text.length;
}

export function splitArguments(text) {
  const parts = [];
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === '"') index = skipString(text, index) - 1;
    else if (character in CLOSING) index = findClosing(text, index);
    else if (character === ",") {
      parts.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  const last = text.slice(start).trim();
  return last ? [...parts, last] : parts;
}

/**
 * All calls of the functions that match, with their arguments and the calls chained to them,
 * like new Finder(1, 2).WithTarget()
 */
export function* findCalls(text, pattern) {
  for (const match of text.matchAll(new RegExp(`(?:${pattern.source})\\s*\\(`, "g"))) {
    const open = match.index + match[0].length - 1;
    let end = findClosing(text, open);
    const call = { name: match[0].slice(0, -1).trim(), args: splitArguments(text.slice(open + 1, end)), start: match.index, chain: [] };
    for (;;) {
      const next = /^\s*\.(\w+)\s*\(/.exec(text.slice(end + 1, end + 200));
      if (!next) break;
      const nextOpen = end + next[0].length;
      end = findClosing(text, nextOpen);
      call.chain.push({ name: next[1], args: splitArguments(text.slice(nextOpen + 1, end)) });
    }
    call.end = end + 1;
    yield call;
  }
}

/** The body of the block that starts after the given index */
export function blockAfter(text, index) {
  const open = text.indexOf("{", index);
  return open < 0 ? "" : text.slice(open + 1, findClosing(text, open));
}
