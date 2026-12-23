import hljs from "highlight.js/lib/core";
import type { HLJSApi, Language } from "highlight.js";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import lua from "highlight.js/lib/languages/lua";
import markdown from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import python from "highlight.js/lib/languages/python";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import scss from "highlight.js/lib/languages/scss";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

// INI as osu!'s skin.ini writes it: `Key: Value` as well as `Key = Value`, `//` comments as well as
// `;` and `#`, and colors as number lists (`Combo1: 255,128,0`).
function ini(hljs: HLJSApi): Language {
	return {
		name: "INI",
		case_insensitive: true,
		contains: [
			hljs.COMMENT(/\/\//, /$/),
			hljs.COMMENT(/[;#]/, /$/),
			{ className: "section", begin: /^[ \t]*\[[^\]\n]+\]/ },
			{
				// Greedy and within one line: a lazy match with a lookahead was quadratic on long runs of spaces.
				begin: /^[ \t]*[^\s:=[;#/](?:[^:=\n]*[^\s:=])?(?=[ \t]*[:=])/,
				className: "attr",
				starts: {
					end: /$/,
					contains: [
						{ className: "number", begin: /-?\b\d+(\.\d+)?\b/ },
						{ className: "literal", begin: /\b(true|false|yes|no|on|off)\b/ },
						hljs.QUOTE_STRING_MODE
					]
				}
			}
		]
	};
}

// A small set of languages, so the bundle stays light.
const GRAMMARS = {
	bash,
	c,
	cpp,
	csharp,
	css,
	diff,
	go,
	ini,
	java,
	javascript,
	json,
	kotlin,
	lua,
	markdown,
	php,
	python,
	ruby,
	rust,
	scss,
	sql,
	typescript,
	xml,
	yaml
};
for (const [name, grammar] of Object.entries(GRAMMARS)) hljs.registerLanguage(name, grammar);

type Grammar = keyof typeof GRAMMARS;

/** `[code lang=…]` values: the extension people type, its display name and its grammar. */
const LANGUAGES: Record<string, { name: string; grammar: Grammar }> = {
	ts: { name: "TypeScript", grammar: "typescript" },
	tsx: { name: "TypeScript", grammar: "typescript" },
	js: { name: "JavaScript", grammar: "javascript" },
	jsx: { name: "JavaScript", grammar: "javascript" },
	json: { name: "JSON", grammar: "json" },
	css: { name: "CSS", grammar: "css" },
	scss: { name: "SCSS", grammar: "scss" },
	html: { name: "HTML", grammar: "xml" },
	xml: { name: "XML", grammar: "xml" },
	svg: { name: "SVG", grammar: "xml" },
	py: { name: "Python", grammar: "python" },
	sh: { name: "Shell", grammar: "bash" },
	bash: { name: "Bash", grammar: "bash" },
	lua: { name: "Lua", grammar: "lua" },
	ini: { name: "INI", grammar: "ini" },
	cfg: { name: "Config", grammar: "ini" },
	toml: { name: "TOML", grammar: "ini" },
	yml: { name: "YAML", grammar: "yaml" },
	yaml: { name: "YAML", grammar: "yaml" },
	c: { name: "C", grammar: "c" },
	h: { name: "C", grammar: "c" },
	cpp: { name: "C++", grammar: "cpp" },
	cs: { name: "C#", grammar: "csharp" },
	java: { name: "Java", grammar: "java" },
	kt: { name: "Kotlin", grammar: "kotlin" },
	rs: { name: "Rust", grammar: "rust" },
	go: { name: "Go", grammar: "go" },
	php: { name: "PHP", grammar: "php" },
	rb: { name: "Ruby", grammar: "ruby" },
	sql: { name: "SQL", grammar: "sql" },
	md: { name: "Markdown", grammar: "markdown" },
	diff: { name: "Diff", grammar: "diff" }
};

/** The extensions `[code lang=…]` knows. */
export const CODE_EXTENSIONS: readonly string[] = Object.keys(LANGUAGES);

const VALID = /^[a-z0-9+#-]{1,20}$/i;

/** What a code block's header shows; null for a value that isn't a short extension. */
export function codeLanguage(lang: string): { name: string; ext: string; known: boolean } | null {
	if (!VALID.test(lang)) return null;
	const ext = lang.toLowerCase();
	const known = Object.hasOwn(LANGUAGES, ext) ? LANGUAGES[ext] : undefined;
	return known ? { name: known.name, ext, known: true } : { name: lang, ext: lang, known: false };
}

/** The code as escaped HTML with hljs-* spans, or null when the language has no grammar here. */
export function highlightCode(code: string, lang: string): string | null {
	const ext = lang.toLowerCase();
	const known = VALID.test(lang) && Object.hasOwn(LANGUAGES, ext) ? LANGUAGES[ext] : undefined;
	if (!known) return null;
	return hljs.highlight(code, { language: known.grammar, ignoreIllegals: true }).value;
}
