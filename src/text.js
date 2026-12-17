/**
 * Splits text into plain and `backtick-delimited` code segments so the UI can
 * render inline code without ever interpreting deck content as HTML.
 */
export function splitInlineCode(text) {
  return text
    .split('`')
    .map((value, index) => ({ value, code: index % 2 === 1 }))
    .filter((segment) => segment.value !== '');
}
