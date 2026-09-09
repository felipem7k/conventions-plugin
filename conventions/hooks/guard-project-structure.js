const fs = require("fs");
const os = require("os");
const path = require("path");
const { readHookInput, allow, denyToolUse } = require("./lib/hook-io");

const IGNORED_PATH_SEGMENTS = [
    ".git",
    ".claude",
    "node_modules",
    "vendor",
    "dist",
    "build",
    ".next",
    ".nuxt",
    "coverage",
    "__pycache__"
];

const isIgnoredPath = (filePath) => {
    const normalized = filePath.replace(/\\/g, "/");
    const temporaryRoot = os.tmpdir().replace(/\\/g, "/");

    if (normalized.toLowerCase().startsWith(temporaryRoot.toLowerCase())) {
        return true;
    }

    return IGNORED_PATH_SEGMENTS.some((segment) => normalized.includes("/" + segment + "/"));
};

const findNewTreeRoot = (filePath) => {
    let directory = path.dirname(path.resolve(filePath));
    let root = null;

    while (!fs.existsSync(directory)) {
        root = directory;

        const parent = path.dirname(directory);
        if (parent === directory) {
            return null;
        }

        directory = parent;
    }

    return root;
};

const stateFileFor = (sessionId) => {
    const safeId = String(sessionId || "unknown").replace(/[^A-Za-z0-9_-]/g, "");
    return path.join(os.tmpdir(), "claude-conventions-structure-" + safeId + ".json");
};

const readWarnedRoots = (stateFile) => {
    try {
        const parsed = JSON.parse(fs.readFileSync(stateFile, "utf8"));
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const rememberRoot = (stateFile, roots, root) => {
    try {
        fs.writeFileSync(stateFile, JSON.stringify([...roots, root]));
    } catch {
        // A guard that cannot persist its state would fire on every file of the same
        // new tree, so failing to write is a reason to stay silent, not to block.
    }
};

const main = async () => {
    const input = await readHookInput();
    const filePath = input?.tool_input?.file_path;

    if (typeof filePath !== "string" || isIgnoredPath(filePath)) {
        allow();
        return;
    }

    const root = findNewTreeRoot(filePath);
    if (!root) {
        allow();
        return;
    }

    const stateFile = stateFileFor(input?.session_id);
    const warnedRoots = readWarnedRoots(stateFile);

    if (warnedRoots.includes(root)) {
        allow();
        return;
    }

    rememberRoot(stateFile, warnedRoots, root);

    denyToolUse([
        "conventions:project-structure — this Write would create a directory tree that does not exist yet:",
        "",
        "  " + root,
        "",
        "That convention is mandatory before scaffolding: invoke the conventions:project-structure skill,",
        "present the proposed folder layout as a tree, and get the user to confirm it before creating files.",
        "",
        "If the layout was already agreed in this conversation, just run the Write again — this guard fires",
        "once per new tree per session."
    ].join("\n"));
};

main();
