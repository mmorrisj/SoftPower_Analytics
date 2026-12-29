const isDigit = (c: string | undefined) => c !== undefined && c >= '0' && c <= '9';

/** True when a figure runs on past this edge: a digit, or a comma or point with a digit beyond it. */
function runsOn(text: string, at: number, step: 1 | -1): boolean {
  if (isDigit(text[at])) return true;
  return (text[at] === ',' || text[at] === '.') && isDigit(text[at + step]);
}

/**
 * Whether a document prints this phrase as it stands. A figure at either end
 * of the phrase must not be part of a longer figure, so "24 reported" is not
 * found in "124 reported", nor "4.7" in "4.75".
 */
export function printed(text: string, phrase: string): boolean {
  for (let at = text.indexOf(phrase); at !== -1; at = text.indexOf(phrase, at + 1)) {
    const before = isDigit(phrase[0]) && runsOn(text, at - 1, -1);
    const after = isDigit(phrase[phrase.length - 1]) && runsOn(text, at + phrase.length, 1);
    if (!before && !after) return true;
  }
  return false;
}
