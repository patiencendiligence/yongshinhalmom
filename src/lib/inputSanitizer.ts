const HTML_TAG_PATTERN = /<\s*\/?\s*(?:!doctype|!--|[a-z][a-z0-9:-]*)(?:\s[^>]*)?>?/gi;
const SCRIPT_BLOCK_PATTERN = /<\s*(?:script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\s*\/\s*(?:script|style|iframe|object|embed|svg|math)\s*>/gi;
const DANGEROUS_SCHEME_PATTERN = /(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/gi;
const EVENT_HANDLER_PATTERN = /\bon[a-z]{2,24}\s*=/gi;
const SCRIPT_CALL_PATTERN = /(?:document\s*\.\s*cookie|window\s*\.\s*location|\beval\s*\(|\bFunction\s*\()/gi;

export function hasUnsafeInput(value: string): boolean {
  if (!value) return false;
  HTML_TAG_PATTERN.lastIndex = 0;
  SCRIPT_BLOCK_PATTERN.lastIndex = 0;
  DANGEROUS_SCHEME_PATTERN.lastIndex = 0;
  EVENT_HANDLER_PATTERN.lastIndex = 0;
  SCRIPT_CALL_PATTERN.lastIndex = 0;

  return (
    SCRIPT_BLOCK_PATTERN.test(value) ||
    HTML_TAG_PATTERN.test(value) ||
    DANGEROUS_SCHEME_PATTERN.test(value) ||
    EVENT_HANDLER_PATTERN.test(value) ||
    SCRIPT_CALL_PATTERN.test(value)
  );
}

export function stripUnsafeInput(value: string): string {
  if (!value) return "";
  let prev = value;
  for (let i = 0; i < 5; i++) {
    const next = prev
      .replace(SCRIPT_BLOCK_PATTERN, "")
      .replace(HTML_TAG_PATTERN, "")
      .replace(DANGEROUS_SCHEME_PATTERN, "")
      .replace(EVENT_HANDLER_PATTERN, "")
      .replace(SCRIPT_CALL_PATTERN, "");
    if (next === prev) break;
    prev = next;
  }
  return prev;
}
