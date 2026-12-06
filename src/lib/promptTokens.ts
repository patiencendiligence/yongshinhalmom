/**
 * Renders the `${...}` tokens that appear inside prompt strings stored in env vars.
 *
 * Only an explicit allow-list is supported, and nothing is ever evaluated as code:
 *   - `${name}` / `${env.NAME}` -> looked up in the `vars` map (unknown names are left as-is)
 *   - `${lang === "ko" ? "Korean" : "English"}` -> simple language ternary
 * Rendering is a single pass: values inserted into the template are NOT scanned again.
 * Call it on the raw template BEFORE any user-provided text is appended.
 */
export type PromptVars = Record<string, string>;

const TOKEN = /\$\{\s*([^{}]+?)\s*\}/g;
const LANG_TERNARY =
  /^lang\s*(===|==|!==|!=)\s*(["'])([\w-]+)\2\s*\?\s*(["'])(.*?)\4\s*:\s*(["'])(.*?)\6$/;

export function renderPromptTokens(template: string, vars: PromptVars, lang: string): string {
  if (!template || !template.includes("${")) return template;
  return template.replace(TOKEN, (whole, expr: string) => {
    const ternary = LANG_TERNARY.exec(expr);
    if (ternary) {
      const [, op, , target, , whenTrue, , whenFalse] = ternary;
      const equal = lang === target;
      return (op === "===" || op === "==" ? equal : !equal) ? whenTrue : whenFalse;
    }
    if (Object.prototype.hasOwnProperty.call(vars, expr)) return vars[expr];
    return whole;
  });
}
