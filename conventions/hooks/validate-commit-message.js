const { readHookInput, allow, denyToolUse } = require("./lib/hook-io");

const COMMIT_TYPES = [
    "feat",
    "fix",
    "docs",
    "style",
    "refactor",
    "perf",
    "test",
    "build",
    "ci",
    "chore",
    "revert"
];

const NON_IMPERATIVE_OPENERS = [
    "added",
    "adds",
    "adding",
    "changed",
    "changes",
    "corrected",
    "corrects",
    "created",
    "creates",
    "deleted",
    "deletes",
    "fixed",
    "fixes",
    "implemented",
    "implements",
    "improved",
    "improves",
    "moved",
    "moves",
    "removed",
    "removes",
    "renamed",
    "renames",
    "updated",
    "updates"
];

const GIT_COMMIT_PATTERN = /(?:^|[\s;&|(])git\s+(?:-\S+\s+)*commit\b/;
const MESSAGE_FLAG_PATTERN = /(?:^|\s)(?:--message(?:=|\s+)|-[A-Za-z]*m(?:\s+|=|(?=["'@$])))/;
const REUSED_MESSAGE_PATTERN = /(?:^|\s)(?:--no-edit|--fixup(?:=|\s)|--squash(?:=|\s)|--reuse-message|--reedit-message|--template(?:=|\s)|--file(?:=|\s)|-[CcF]\s)/;
const HEREDOC_PATTERN = /<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1[^\n]*\r?\n([\s\S]*?)\r?\n[ \t]*\2\b/;
const HERESTRING_PATTERN = /@(['"])\r?\n([\s\S]*?)\r?\n\1@/;
const HEADER_PATTERN = /^([a-z]+)(?:\(([^)]+)\))?(!)?: (.+)$/;

const readQuoted = (text, quote) => {
    let value = "";
    let index = 1;

    while (index < text.length) {
        const char = text[index];

        if (char === "\\" && quote === "\"" && index + 1 < text.length) {
            value += text[index + 1];
            index += 2;
            continue;
        }

        if (char === quote) {
            return value;
        }

        value += char;
        index += 1;
    }

    return null;
};

const readMessageValue = (text) => {
    const trimmed = text.replace(/^[=\s]+/, "");

    if (trimmed.startsWith("@'") || trimmed.startsWith("@\"")) {
        const hereString = trimmed.match(HERESTRING_PATTERN);
        return hereString ? hereString[2] : null;
    }

    const firstLine = trimmed.split("\n", 1)[0];
    if (firstLine.includes("<<")) {
        const heredoc = trimmed.match(HEREDOC_PATTERN);
        return heredoc ? heredoc[3] : null;
    }

    const quote = trimmed[0];
    if (quote === "\"" || quote === "'") {
        return readQuoted(trimmed, quote);
    }

    const bare = trimmed.match(/^\S+/);
    return bare ? bare[0] : null;
};

const extractCommitMessage = (command) => {
    const commitMatch = command.match(GIT_COMMIT_PATTERN);
    if (!commitMatch) {
        return null;
    }

    const tail = command.slice(commitMatch.index + commitMatch[0].length);
    if (REUSED_MESSAGE_PATTERN.test(tail)) {
        return null;
    }

    const flagMatch = tail.match(MESSAGE_FLAG_PATTERN);
    if (!flagMatch) {
        return null;
    }

    return readMessageValue(tail.slice(flagMatch.index + flagMatch[0].length));
};

const validate = (message) => {
    const normalized = message.replace(/\r\n/g, "\n");
    const header = normalized.split("\n")[0].trim();

    if (!header) {
        return "the message has no header line.";
    }

    const match = header.match(HEADER_PATTERN);
    if (!match) {
        return `the header does not follow "<type>(<scope>)!: <description>".`;
    }

    const [, type, , breaking, description] = match;

    if (!COMMIT_TYPES.includes(type)) {
        return `"${type}" is not a Conventional Commits type. Use one of: ${COMMIT_TYPES.join(", ")}.`;
    }

    if (description.endsWith(".")) {
        return "the header ends with a period. Drop it.";
    }

    const opener = description.split(/\s+/)[0].toLowerCase();
    if (NON_IMPERATIVE_OPENERS.includes(opener)) {
        return `"${opener}" is past tense or third person. Write the description in the imperative — it should finish the sentence "if applied, this commit will...".`;
    }

    if (breaking && !/^BREAKING CHANGE: /m.test(normalized)) {
        return "the header is marked with \"!\" but there is no \"BREAKING CHANGE: \" footer explaining the impact.";
    }

    return null;
};

const main = async () => {
    const input = await readHookInput();
    const command = input?.tool_input?.command;

    if (typeof command !== "string") {
        allow();
        return;
    }

    // Fail open: an unparseable command is far more likely to be an exotic quoting
    // form than a bad message, and a validator that blocks on its own confusion is
    // worse than no validator at all.
    const message = extractCommitMessage(command);
    if (!message) {
        allow();
        return;
    }

    const problem = validate(message);
    if (!problem) {
        allow();
        return;
    }

    const header = message.replace(/\r\n/g, "\n").split("\n")[0].trim();

    denyToolUse([
        `conventions:git-conventions — this commit message was rejected: ${problem}`,
        "",
        `Header: ${header}`,
        "",
        "Format: <type>(<scope>)!: <description>",
        `Types: ${COMMIT_TYPES.join(", ")}`,
        "Rules: scope optional, imperative mood, no trailing period, \"!\" needs a BREAKING CHANGE footer.",
        "",
        "Rewrite the message and run the commit again."
    ].join("\n"));
};

main();
