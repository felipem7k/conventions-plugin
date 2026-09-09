const readHookInput = () => new Promise((resolve) => {
    if (process.stdin.isTTY) {
        resolve({});
        return;
    }

    let raw = "";

    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
        raw += chunk;
    });
    process.stdin.on("error", () => resolve({}));
    process.stdin.on("end", () => {
        try {
            resolve(JSON.parse(raw));
        } catch {
            resolve({});
        }
    });
});

const allow = () => {
    process.exit(0);
};

const denyToolUse = (reason) => {
    process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
            hookEventName: "PreToolUse",
            permissionDecision: "deny",
            permissionDecisionReason: reason
        }
    }));
    process.exit(0);
};

const reportToModel = (message) => {
    process.stderr.write(message);
    process.exit(2);
};

module.exports = {
    readHookInput,
    allow,
    denyToolUse,
    reportToModel
};
