const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const HOOKS_DIR = path.join(__dirname, "..");
const SANDBOX = path.join(os.tmpdir(), "conventions-hook-tests");

// The structure guard deliberately ignores everything under the OS temp directory,
// so its fixtures have to live somewhere else or every case would trivially pass.
const STRUCTURE_SANDBOX = path.join(os.homedir(), ".conventions-hook-tests");

let failures = 0;

const report = (passed, label, detail) => {
    if (!passed) {
        failures += 1;
    }

    console.log((passed ? "  ok   " : "  FAIL ") + label);

    if (!passed && detail) {
        console.log("         " + detail);
    }
};

const invoke = (script, payload) => {
    try {
        const stdout = execFileSync("node", [path.join(HOOKS_DIR, script)], {
            input: JSON.stringify(payload),
            encoding: "utf8",
            stdio: ["pipe", "pipe", "pipe"]
        });

        return {
            blocked: stdout.includes("\"deny\""),
            reported: false,
            output: stdout
        };
    } catch (error) {
        return {
            blocked: false,
            reported: error.status === 2,
            output: error.stderr || ""
        };
    }
};

const resetSandbox = () => {
    fs.rmSync(SANDBOX, {
        recursive: true,
        force: true
    });
    fs.mkdirSync(SANDBOX, {
        recursive: true
    });
};

const testCommitMessages = () => {
    console.log("\nvalidate-commit-message.js");

    const allowed = [
        "ls -la",
        "git status",
        "git log --format=%s",
        "git commit -m \"feat: add dark mode toggle\"",
        "git commit -m \"feat(auth): add password reset flow\"",
        "git add . && git commit -m \"fix(api): correct pagination offset\"",
        "git commit -am \"chore: update dependencies\"",
        "git -c user.name=x commit -m \"docs: rewrite readme intro\"",
        "git commit --amend --no-edit",
        "git commit -F /tmp/msg.txt",
        "git commit -m \"feat(api)!: remove /v1/users\n\nBREAKING CHANGE: use /v2/users instead\"",
        "git commit -m \"$(cat <<'EOF'\nfeat(hooks): add commit validator\n\nCo-Authored-By: Claude Opus 5 <noreply@anthropic.com>\nEOF\n)\"",
        "git commit -m @'\nfeat(hooks): add style checker\n'@"
    ];

    const blocked = [
        "git commit -m \"Add dark mode\"",
        "git commit -m \"feat: add dark mode toggle.\"",
        "git commit -m \"fix: fixed null check in login handler\"",
        "git commit -m \"feature: add thing\"",
        "git commit -m \"feat!: drop node 16\"",
        "git commit -m \"chore: updates the deps\"",
        "git commit -m \"$(cat <<'EOF'\nAdded the commit validator\nEOF\n)\"",
        "git commit -m @'\nfixed: the thing.\n'@"
    ];

    for (const command of allowed) {
        const result = invoke("validate-commit-message.js", {
            tool_name: "Bash",
            tool_input: {
                command
            }
        });

        report(!result.blocked, "allows: " + command.replace(/\n/g, "\\n").slice(0, 58));
    }

    for (const command of blocked) {
        const result = invoke("validate-commit-message.js", {
            tool_name: "Bash",
            tool_input: {
                command
            }
        });

        report(result.blocked, "blocks: " + command.replace(/\n/g, "\\n").slice(0, 58));
    }
};

const CODE_STYLE_CASES = [
    ["clean.js", "const user = {\n    name: \"Alex\",\n    role: \"backend\"\n};\n", false],
    ["inline-object.js", "const user = { name: \"Alex\", role: \"backend\" };\n", true],
    ["nested.js", "const s = [\n    {\n        id: \"home\",\n        label: { pt: \"Inicio\", en: \"Home\" }\n    }\n];\n", true],
    ["destructure.js", "const { name, role } = user;\nconst { a: b } = user;\n", false],
    ["import.js", "import { useState, useEffect } from \"react\";\n", false],
    ["arrow.js", "const run = () => {\n    return 1;\n};\n", false],
    ["branch.js", "if (ready) {\n    start();\n}\n", false],
    ["type.ts", "const parse = (input: { raw: string }): void => {\n    handle(input);\n};\n", false],
    ["interface.ts", "interface User { name: string; role: string }\n", false],
    ["object.ts", "const user = { name: \"Alex\", role: \"backend\" };\n", true],
    ["aligned.js", "const home = {\n    title:        \"Home\",\n    desc:         \"Charts here.\"\n};\n", true],
    ["one-pad.js", "const gap = 1;\nconst total =  compute();\n", false],
    ["clean.css", ".card {\n    display: flex;\n    gap: 12px;\n}\n", false],
    ["one-line.css", ".card { display: flex; gap: 12px; }\n", true],
    ["media.css", "@media (min-width: 600px) {\n    .card {\n        gap: 8px;\n    }\n}\n", false],
    ["two-space.js", "const run = () => {\n  const a = 1;\n  return a;\n};\n", true],
    ["tabs.js", "const run = () => {\n\treturn 1;\n};\n", true],
    ["clean.lua", "local config = {\n    driver = \"mysql\",\n    host = \"127.0.0.1\"\n}\n", false],
    ["inline.lua", "local config = { driver = \"mysql\", host = \"127.0.0.1\" }\n", true],
    ["call.lua", "local ok = doThing(1, 2)\nif ok then\n    print(ok)\nend\n", false],
    ["clean.php", "$c = [\n    \"driver\" => \"mysql\",\n    \"host\" => \"127.0.0.1\"\n];\n", false],
    ["inline.php", "$c = [\"driver\" => \"mysql\", \"host\" => \"127.0.0.1\"];\n", true],
    ["list.php", "$items = [1, 2, 3];\n", false],
    ["clean.py", "user = {\n    \"name\": \"Alex\",\n    \"role\": \"backend\"\n}\n", false],
    ["inline.py", "user = {\"name\": \"Alex\", \"role\": \"backend\"}\n", true],
    ["fstring.py", "label = f\"{value:>10}\"\nother = f\"{count:04d}\"\n", false],
    ["comprehension.py", "squares = {k: v for k, v in pairs}\n", false],
    ["notes.md", "Some { a: 1 } text\n", false]
];

const testCodeStyle = () => {
    console.log("\ncheck-code-style.js");
    resetSandbox();

    for (const [fileName, content, shouldReport] of CODE_STYLE_CASES) {
        const filePath = path.join(SANDBOX, fileName);
        fs.writeFileSync(filePath, content);

        const result = invoke("check-code-style.js", {
            tool_name: "Write",
            tool_input: {
                file_path: filePath,
                content
            }
        });

        report(
            result.reported === shouldReport,
            (shouldReport ? "flags:  " : "clean:  ") + fileName,
            result.reported ? result.output.split("\n").slice(2, 4).join(" | ").trim() : ""
        );
    }

    const formattedDir = path.join(SANDBOX, "with-editorconfig");
    fs.mkdirSync(formattedDir, {
        recursive: true
    });
    fs.writeFileSync(path.join(formattedDir, ".editorconfig"), "root = true\n[*]\nindent_size = 2\n");

    const violating = "const user = { name: \"Alex\", role: \"backend\" };\n";
    const formattedFile = path.join(formattedDir, "app.js");
    fs.writeFileSync(formattedFile, violating);

    const respected = invoke("check-code-style.js", {
        tool_name: "Write",
        tool_input: {
            file_path: formattedFile,
            content: violating
        }
    });

    report(!respected.reported, "stays quiet in a project that has .editorconfig");

    const editFile = path.join(SANDBOX, "edit-target.js");
    const existing = [
        "const first = 1;",
        "const second = 2;",
        "const third = 3;",
        "const fourth = 4;",
        "const user = { name: \"Alex\", role: \"backend\" };",
        "const sixth = 6;"
    ].join("\n") + "\n";

    fs.writeFileSync(editFile, existing);

    const edited = invoke("check-code-style.js", {
        tool_name: "Edit",
        tool_input: {
            file_path: editFile,
            old_string: "const user = null;",
            new_string: "const user = { name: \"Alex\", role: \"backend\" };"
        }
    });

    const line = edited.output.match(/L(\d+)/);
    report(edited.reported && line && line[1] === "5", "maps an Edit back to the real file line (L5)");

    const untouched = invoke("check-code-style.js", {
        tool_name: "Edit",
        tool_input: {
            file_path: editFile,
            old_string: "const sixth = 6;",
            new_string: "const sixth = 60;"
        }
    });

    report(!untouched.reported, "never reports code the edit did not touch");
};

const testProjectStructure = () => {
    console.log("\nguard-project-structure.js");

    fs.rmSync(STRUCTURE_SANDBOX, {
        recursive: true,
        force: true
    });
    fs.mkdirSync(STRUCTURE_SANDBOX, {
        recursive: true
    });

    const sessionOne = "test-session-one";
    const sessionTwo = "test-session-two";

    for (const id of [sessionOne, sessionTwo]) {
        const stateFile = path.join(os.tmpdir(), "claude-conventions-structure-" + id + ".json");
        fs.rmSync(stateFile, {
            force: true
        });
    }

    const guard = (filePath, sessionId) => invoke("guard-project-structure.js", {
        session_id: sessionId,
        tool_name: "Write",
        tool_input: {
            file_path: filePath
        }
    }).blocked;

    const newTree = path.join(STRUCTURE_SANDBOX, "brand-new-app");

    report(!guard(path.join(STRUCTURE_SANDBOX, "thing.js"), sessionOne), "allows a write into an existing directory");
    report(guard(path.join(newTree, "src/index.js"), sessionOne), "blocks the first write into a new tree");
    report(!guard(path.join(newTree, "src/utils.js"), sessionOne), "allows the same tree again in the same session");
    report(guard(path.join(newTree, "src/other.js"), sessionTwo), "blocks the same tree in a different session");
    report(guard(path.join(STRUCTURE_SANDBOX, "another-app/lib/main.js"), sessionOne), "blocks a second, different new tree");
    report(!guard(path.join(STRUCTURE_SANDBOX, "repo/node_modules/pkg/new/index.js"), sessionOne), "ignores node_modules");
    report(!guard(path.join(STRUCTURE_SANDBOX, "repo/.git/hooks/new/thing.js"), sessionOne), "ignores .git");
    report(!guard(path.join(os.tmpdir(), "scratch-xyz", "notes.js"), sessionOne), "ignores the OS temp directory");
};

const testDogfood = () => {
    console.log("\ndogfood: the hook sources pass their own style checker");

    const sources = [
        "lib/hook-io.js",
        "validate-commit-message.js",
        "check-code-style.js",
        "guard-project-structure.js"
    ];

    for (const source of sources) {
        const filePath = path.join(HOOKS_DIR, source);
        const result = invoke("check-code-style.js", {
            tool_name: "Write",
            tool_input: {
                file_path: filePath,
                content: fs.readFileSync(filePath, "utf8")
            }
        });

        report(!result.reported, source, result.output.split("\n").slice(2, 4).join(" | ").trim());
    }
};

testCommitMessages();
testCodeStyle();
testProjectStructure();
testDogfood();

for (const directory of [SANDBOX, STRUCTURE_SANDBOX]) {
    fs.rmSync(directory, {
        recursive: true,
        force: true
    });
}

console.log(failures === 0 ? "\nall passed" : "\n" + failures + " failing");
process.exit(failures === 0 ? 0 : 1);
