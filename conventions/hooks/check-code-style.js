const fs = require("fs");
const path = require("path");
const { readHookInput, allow, reportToModel } = require("./lib/hook-io");

const LANGUAGE_BY_EXTENSION = {
    ".js": "js",
    ".jsx": "js",
    ".mjs": "js",
    ".cjs": "js",
    ".ts": "js",
    ".tsx": "js",
    ".vue": "js",
    ".svelte": "js",
    ".css": "css",
    ".scss": "css",
    ".less": "css",
    ".php": "php",
    ".py": "python",
    ".lua": "lua",
    ".html": "html"
};

const IGNORED_PATH_SEGMENTS = [
    "node_modules",
    "vendor",
    "dist",
    "build",
    "coverage",
    ".next",
    ".nuxt",
    ".git"
];

// A project that ships its own formatter config owns the formatting decision, so
// the hook stays quiet there — see the "respect the project's config" clause in
// the code-style skill.
const FORMATTER_CONFIG_FILES = [
    ".editorconfig",
    ".prettierrc",
    ".prettierrc.json",
    ".prettierrc.json5",
    ".prettierrc.yml",
    ".prettierrc.yaml",
    ".prettierrc.js",
    ".prettierrc.cjs",
    ".prettierrc.mjs",
    ".prettierrc.toml",
    "prettier.config.js",
    "prettier.config.cjs",
    "prettier.config.mjs",
    ".stylua.toml",
    "stylua.toml",
    "pint.json",
    ".php-cs-fixer.php",
    ".php-cs-fixer.dist.php",
    "ruff.toml",
    ".ruff.toml",
    "setup.cfg"
];

const TYPE_KEYWORDS = [
    "string",
    "number",
    "boolean",
    "unknown",
    "any",
    "void",
    "never",
    "null",
    "undefined",
    "symbol",
    "bigint",
    "object"
];

const KEY_VALUE_PATTERN = /(?:^|[{,])\s*(?:"[^"]+"|'[^']+'|`[^`]+`|\[[^\]]+\]|[A-Za-z_$][\w$]*)\s*:\s*[^,}\s]/;
const CSS_ONE_LINE_RULE = /\{[^{}]*[\w-]+\s*:[^{}]*\}/;
const CSS_STACKED_DECLARATIONS = /[\w-]+\s*:[^;{}]+;\s*[\w-]+\s*:/;
const INLINE_STYLE_ATTRIBUTE = /style\s*=\s*"([^"]*)"/g;
const ALIGNED_AFTER_TOKEN = /(?::|=>|=)[ \t]{2,}\S/;
const ALIGNED_BEFORE_TOKEN = /\S[ \t]{2,}(?::|=>|=)[ \t]/;
const COMMENT_START = /(\/\/|#|--)/;

const isIgnoredPath = (filePath) => {
    const normalized = filePath.replace(/\\/g, "/");
    if (/\.min\.[a-z]+$/.test(normalized)) {
        return true;
    }

    return IGNORED_PATH_SEGMENTS.some((segment) => normalized.includes("/" + segment + "/"));
};

const readsAsFormatterConfig = (filePath, pattern) => {
    try {
        return pattern.test(fs.readFileSync(filePath, "utf8"));
    } catch {
        return false;
    }
};

const hasFormatterConfig = (filePath) => {
    let directory = path.dirname(path.resolve(filePath));

    while (true) {
        for (const name of FORMATTER_CONFIG_FILES) {
            if (fs.existsSync(path.join(directory, name))) {
                return true;
            }
        }

        if (readsAsFormatterConfig(path.join(directory, "pyproject.toml"), /\[tool\.(?:black|ruff)\]/)) {
            return true;
        }

        if (readsAsFormatterConfig(path.join(directory, "package.json"), /"prettier"\s*:/)) {
            return true;
        }

        const parent = path.dirname(directory);
        if (parent === directory) {
            return false;
        }

        directory = parent;
    }
};

const matchSpans = (line, pattern) => {
    const spans = [];
    let match = pattern.exec(line);

    while (match !== null) {
        spans.push({
            text: match[0],
            index: match.index
        });
        match = pattern.exec(line);
    }

    pattern.lastIndex = 0;
    return spans;
};

const looksLikeTypeAnnotation = (span) => {
    const inner = span.slice(1, -1);
    if (/["'`(]|\d/.test(inner)) {
        return false;
    }

    return TYPE_KEYWORDS.some((keyword) => new RegExp(":\\s*" + keyword + "\\b").test(inner));
};

const isLuaTable = (span) => {
    const inner = span.slice(1, -1);
    if (!inner.trim()) {
        return false;
    }

    return /(?:^|,)\s*(?:\[[^\]]+\]|[A-Za-z_]\w*)\s*=(?![=~])/.test(inner);
};

const skipsInlineCollectionCheck = (line, language) => {
    const trimmed = line.trim();

    if (!trimmed || /^(?:\/\/|\/\*|\*|#|--)/.test(trimmed)) {
        return true;
    }

    if (/^\s*(?:import|export)\s/.test(line)) {
        return true;
    }

    if (/^\s*(?:export\s+)?(?:declare\s+)?(?:interface|type)\s/.test(line)) {
        return true;
    }

    if (/(?:const|let|var)\s*\{[^}]*\}\s*=/.test(line)) {
        return true;
    }

    if (language === "python" && (/\bf["']/.test(line) || /\bfor\b/.test(line))) {
        return true;
    }

    return false;
};

const findInlineCollections = (line, language) => {
    if (skipsInlineCollectionCheck(line, language)) {
        return [];
    }

    if (language === "php") {
        return matchSpans(line, /\[[^\[\]]*\]/g).filter((span) => span.text.includes("=>"));
    }

    if (language === "lua") {
        return matchSpans(line, /\{[^{}]*\}/g).filter((span) => isLuaTable(span.text));
    }

    return matchSpans(line, /\{[^{}]*\}/g)
        .filter((span) => KEY_VALUE_PATTERN.test(span.text))
        .filter((span) => !(language === "js" && looksLikeTypeAnnotation(span.text)));
};

const findCommentIndex = (line) => {
    const match = line.match(COMMENT_START);
    return match ? match.index : line.length;
};

const checkInlineCollections = (lines, language) => {
    const violations = [];

    lines.forEach((line, index) => {
        if (findInlineCollections(line, language).length === 0) {
            return;
        }

        violations.push({
            offset: index,
            rule: "object/table collapsed onto one line — one property per line",
            excerpt: line.trim()
        });
    });

    return violations;
};

const checkCss = (lines) => {
    const violations = [];

    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (!trimmed || /^(?:\/\*|\*|\/\/)/.test(trimmed)) {
            return;
        }

        if (CSS_ONE_LINE_RULE.test(line) || CSS_STACKED_DECLARATIONS.test(line)) {
            violations.push({
                offset: index,
                rule: "CSS declarations on one line — one property per line",
                excerpt: trimmed
            });
            return;
        }

        for (const span of matchSpans(line, INLINE_STYLE_ATTRIBUTE)) {
            const declarations = span.text.split(";").filter((part) => part.includes(":"));
            if (declarations.length > 1) {
                violations.push({
                    offset: index,
                    rule: "inline style attribute with more than one property — one property per line",
                    excerpt: trimmed
                });
                return;
            }
        }
    });

    return violations;
};

// Column alignment is only convincing as a pattern: a single padded line is noise,
// two or more inside a small window is somebody lining values up by hand.
const checkColumnAlignment = (lines) => {
    const suspects = [];

    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (!trimmed || /^(?:\/\/|\/\*|\*|#|--)/.test(trimmed) || line.includes("://")) {
            return;
        }

        const code = line.slice(0, findCommentIndex(line));

        if (ALIGNED_AFTER_TOKEN.test(code) || ALIGNED_BEFORE_TOKEN.test(code)) {
            suspects.push({
                offset: index,
                excerpt: trimmed
            });
        }
    });

    const clustered = suspects.filter((suspect, position) => {
        const neighbours = [suspects[position - 1], suspects[position + 1]].filter(Boolean);
        return neighbours.some((neighbour) => Math.abs(neighbour.offset - suspect.offset) <= 4);
    });

    if (clustered.length === 0) {
        return [];
    }

    return [
        {
            offset: clustered[0].offset,
            rule: "values aligned into a column — use a single space after the key",
            excerpt: clustered[0].excerpt
        }
    ];
};

const checkIndentation = (lines) => {
    const violations = [];
    const tabIndex = lines.findIndex((line) => /^\t/.test(line));

    if (tabIndex !== -1) {
        violations.push({
            offset: tabIndex,
            rule: "tab indentation — use 4 spaces",
            excerpt: lines[tabIndex].trim()
        });
    }

    const offGrid = lines
        .map((line, index) => ({
            line,
            index
        }))
        .filter(({ line }) => /^ +\S/.test(line) && !/^ +\*/.test(line))
        .filter(({ line }) => line.match(/^ +/)[0].length % 4 !== 0);

    if (offGrid.length >= 2) {
        violations.push({
            offset: offGrid[0].index,
            rule: "indentation is not a multiple of 4 spaces",
            excerpt: offGrid[0].line.trim()
        });
    }

    return violations;
};

const runsCssCheck = (language, extension) => {
    return ["css", "html", "php"].includes(language) || [".vue", ".svelte"].includes(extension);
};

const runsInlineCollectionCheck = (language) => {
    return ["js", "python", "php", "lua"].includes(language);
};

const collectSnippets = (toolInput) => {
    if (typeof toolInput.content === "string") {
        return [
            {
                text: toolInput.content,
                isWholeFile: true
            }
        ];
    }

    if (Array.isArray(toolInput.edits)) {
        return toolInput.edits
            .filter((edit) => typeof edit.new_string === "string")
            .map((edit) => ({
                text: edit.new_string,
                isWholeFile: false
            }));
    }

    if (typeof toolInput.new_string === "string") {
        return [
            {
                text: toolInput.new_string,
                isWholeFile: false
            }
        ];
    }

    return [];
};

const locateSnippet = (filePath, snippet) => {
    try {
        const content = fs.readFileSync(filePath, "utf8");
        const index = content.indexOf(snippet);
        if (index === -1) {
            return 0;
        }

        return content.slice(0, index).split("\n").length - 1;
    } catch {
        return 0;
    }
};

const inspect = (snippet, language, extension) => {
    const lines = snippet.text.split("\n");
    const violations = [];

    if (runsInlineCollectionCheck(language)) {
        violations.push(...checkInlineCollections(lines, language));
    }

    if (runsCssCheck(language, extension)) {
        violations.push(...checkCss(lines));
    }

    violations.push(...checkColumnAlignment(lines));

    // Indentation is inherited from the surrounding file on an edit, so judging it
    // is only fair when the whole file was just written.
    if (snippet.isWholeFile) {
        violations.push(...checkIndentation(lines));
    }

    return violations;
};

const main = async () => {
    const input = await readHookInput();
    const toolInput = input?.tool_input;
    const filePath = toolInput?.file_path;

    if (typeof filePath !== "string" || isIgnoredPath(filePath)) {
        allow();
        return;
    }

    const extension = path.extname(filePath).toLowerCase();
    const language = LANGUAGE_BY_EXTENSION[extension];

    if (!language || hasFormatterConfig(filePath)) {
        allow();
        return;
    }

    const violations = [];

    for (const snippet of collectSnippets(toolInput)) {
        if (snippet.text.length > 200000) {
            continue;
        }

        const base = snippet.isWholeFile ? 0 : locateSnippet(filePath, snippet.text);

        for (const violation of inspect(snippet, language, extension)) {
            violations.push({
                line: base + violation.offset + 1,
                rule: violation.rule,
                excerpt: violation.excerpt
            });
        }
    }

    if (violations.length === 0) {
        allow();
        return;
    }

    const report = violations
        .slice(0, 10)
        .map((violation) => "  L" + violation.line + "  " + violation.rule + "\n        " + violation.excerpt.slice(0, 100))
        .join("\n");

    reportToModel([
        "conventions:code-style — " + violations.length + " issue(s) in what was just written to " + path.basename(filePath) + ":",
        "",
        report,
        "",
        "Fix these now, before moving on. Read the conventions:code-style skill if a rule is unclear."
    ].join("\n"));
};

main();
