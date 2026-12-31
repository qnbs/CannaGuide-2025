#!/usr/bin/env node
/**
 * Diagnostics for the Graphify MCP server: paths, uv, bash, graph.json, Python imports.
 * Usage: `pnpm run graphify:mcp:doctor` (from the repo root).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ageInDays, ageProblem, compareToHead } from "./graph-freshness.mjs";
import { readReportHeader } from "./graph-report.mjs";
import { selectsGraphifyNodeLauncher } from "./graphify-node-launcher.mjs";
import {
    GRAPHIFYY_VERSION,
    MCP_VERSION,
    UV_EXCLUDE_NEWER,
    isNewerVersion,
    uvRunWithPins,
} from "./graphify-pins.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const graphJson = join(root, "graphify-out", "graph.json");
const launcher = join(root, "scripts", "graphify-mcp-stdio.sh");
const windowsLauncher = join(root, "scripts", "graphify-mcp-stdio-windows.cmd");
const report = join(root, "graphify-out", "GRAPH_REPORT.md");
/** The weekly workflow fails above its own limit; this only tells. */
const REPORT_WARN_DAYS = 30;
// Graphify scores INFERRED edges on a two-value scale: 0.5 for indirect_call
// (every React callback produces one) and 0.8 for everything else. A 0.7 floor
// therefore rejects the tool's own normal output. 0.5 is its true floor, so the
// check still catches missing or corrupt scores without failing on valid graphs.
const MIN_INFERRED_CONFIDENCE = 0.5;
const isWindows = process.platform === "win32";

let failed = false;
const ok = (msg) => console.log(`ok   ${msg}`);
const warn = (msg) => console.error(`warn ${msg}`);
const bad = (msg) => {
    console.error(`fail ${msg}`);
    failed = true;
};

if (!existsSync(launcher)) {
    warn(`legacy launcher missing: ${launcher}`);
} else {
    try {
        const mode = statSync(launcher).mode;
        const execBit = 0o111;
        if (!isWindows && (mode & execBit) === 0) {
            warn("legacy scripts/graphify-mcp-stdio.sh is not executable (chmod +x)");
        } else if (isWindows) {
            ok("launcher script exists (executable bit check skipped on Windows)");
        } else {
            ok("launcher script exists and is executable");
        }
    } catch (e) {
        warn(`legacy launcher stat: ${e.message}`);
    }
}

const header = existsSync(report) ? readReportHeader(readFileSync(report, "utf8")) : null;
if (!header) {
    bad("graphify-out/GRAPH_REPORT.md missing or without its header; run: node ./scripts/graphs.mjs update");
} else {
    const age = ageInDays(header.day);
    const problem = ageProblem(header.day, REPORT_WARN_DAYS);
    if (age < 0) bad(`GRAPH_REPORT.md: ${problem}`);
    else if (problem) warn(`GRAPH_REPORT.md: ${problem}; run: node ./scripts/graphs.mjs update`);
    else ok(`the source of GRAPH_REPORT.md is ${age} day(s) old`);
}

if (!existsSync(graphJson)) {
    warn("graphify-out/graph.json is not built here (it stays local); run: node ./scripts/graphs.mjs update");
} else {
    try {
        const parsed = JSON.parse(readFileSync(graphJson, "utf8"));
        const hasNodes = Array.isArray(parsed.nodes);
        const edgeList = Array.isArray(parsed.edges)
            ? parsed.edges
            : Array.isArray(parsed.links)
              ? parsed.links
              : null;
        const hasEdges = Array.isArray(edgeList);
        if (!hasNodes || !hasEdges) {
            bad("graphify-out/graph.json schema invalid (expected nodes[] and edges[])");
        } else {
            ok("graphify-out/graph.json is valid JSON and schema-like");
        }

        // Validate the raw field: Number() coerces true and [1] to 1, so a malformed
        // edge would otherwise clear the floor. A missing or corrupt score is a
        // corrupt graph, not an absent one — dropping those silently would let an
        // all-corrupt graph fall through to the "no inferred edges" branch and pass.
        const rawInferredScores = edgeList
            .filter((edge) => edge?.confidence === "INFERRED")
            .map((edge) => edge.confidence_score);
        const isValidScore = (score) =>
            typeof score === "number" && Number.isFinite(score);
        const corrupt = rawInferredScores.filter(
            (score) => !isValidScore(score),
        ).length;
        const inferredScores = rawInferredScores.filter(isValidScore);
        if (corrupt > 0) {
            bad(
                `inferred edges with missing or non-numeric confidence_score: ${corrupt} edge(s)`,
            );
        }
        if (inferredScores.length > 0) {
            const belowThreshold = inferredScores.filter(
                (score) => score < MIN_INFERRED_CONFIDENCE,
            ).length;
            if (belowThreshold > 0) {
                bad(
                    `inferred confidence below threshold ${MIN_INFERRED_CONFIDENCE}: ${belowThreshold} edge(s)`,
                );
            } else {
                ok(
                    `inferred confidence threshold >= ${MIN_INFERRED_CONFIDENCE} satisfied (${inferredScores.length} edges)`,
                );
            }
        } else if (corrupt === 0) {
            ok("no inferred edges detected (confidence threshold check skipped)");
        }

        const { state, ahead, behind } = compareToHead(root, parsed.built_at_commit);
        if (state === "equal") ok("graph.json was built from the current commit");
        else if (state === "same-source") ok("graph.json: no source changed since it was built");
        else if (state === "unnamed") bad("graph.json does not name the commit it was built from");
        else if (state === "unknown") warn("graph.json was built from a commit that this clone does not have completely");
        else {
            warn(
                `graph.json is ${state} (${behind} commit(s) missing, ${ahead} not in HEAD); run: node ./scripts/graphs.mjs update`,
            );
        }
    } catch (e) {
        bad(`graphify-out/graph.json: ${e.message}`);
    }
}

const bash = spawnSync("bash", ["--noprofile", "--norc", "-c", "exit 0"], {
    encoding: "utf8",
    shell: isWindows,
});

const nodeLauncher = join(root, "scripts/graphify-mcp-launcher.mjs");
const mcpConfigPath = join(root, ".mcp.json");
if (!existsSync(mcpConfigPath)) {
    bad("root .mcp.json missing -- Claude Code reads the graphify server from it");
} else {
    try {
        const mcpCfg = JSON.parse(readFileSync(mcpConfigPath, "utf8"));
        const graphify = mcpCfg?.mcpServers?.graphify;
        const args = Array.isArray(graphify?.args) ? graphify.args : [];
        const usesNodeLauncher =
            graphify?.command === "node" && selectsGraphifyNodeLauncher(args);
        if (!usesNodeLauncher) {
            bad("root .mcp.json graphify server must be node scripts/graphify-mcp-launcher.mjs");
        } else if (!existsSync(nodeLauncher)) {
            bad("scripts/graphify-mcp-launcher.mjs missing");
        } else {
            ok("root .mcp.json registers the node Graphify launcher");
        }
    } catch (e) {
        bad(`root .mcp.json: ${e.message}`);
    }
}

if (bash.status !== 0) {
    warn("bash not runnable -- legacy shell launcher is advisory");
} else {
    ok("bash runs");
}

if (!existsSync(windowsLauncher)) {
    warn("legacy Windows fallback launcher missing: scripts/graphify-mcp-stdio-windows.cmd");
} else {
    ok("Windows fallback launcher exists");
}

const uvVer = spawnSync("uv", ["--version"], { encoding: "utf8" });
if (uvVer.status !== 0) {
    if (isWindows) {
        console.error(
            "warn uv not on PATH — skipping Python import check on Windows local fallback",
        );
    } else {
        bad("uv not on PATH — https://docs.astral.sh/uv/getting-started/installation/");
    }
} else {
    ok(uvVer.stdout.trim());
}

if (uvVer.status === 0) {
    // Never resolve "whatever is newest on PyPI right now": the versions come
    // from graphify-pins.mjs, the same pins the MCP launcher runs. The
    // unpinned fallback this replaced was taken by CI's own doctor step, which
    // sets neither variable. The variables still override, to try a bump; a
    // release newer than the pin is newer than the cut-off, so the cut-off is
    // then dropped unless GRAPHIFY_EXCLUDE_NEWER names one. Repeating the pins
    // (graphify-update.yml) or picking an older release keeps it, so the
    // transitive dependencies stay frozen.
    const graphifyy = process.env.GRAPHIFYY_VERSION || GRAPHIFYY_VERSION;
    const mcp = process.env.MCP_VERSION || MCP_VERSION;
    const bumped =
        isNewerVersion(graphifyy, GRAPHIFYY_VERSION) || isNewerVersion(mcp, MCP_VERSION);
    const pins = {
        graphifyy,
        mcp,
        excludeNewer: process.env.GRAPHIFY_EXCLUDE_NEWER || (bumped ? null : UV_EXCLUDE_NEWER),
    };
    const graphifyySpec = `graphifyy==${pins.graphifyy}`;
    const mcpSpec = `mcp==${pins.mcp}`;
    const imports = spawnSync(
        "uv",
        [...uvRunWithPins(pins), "python", "-c", "import mcp, graphify"],
        {
            encoding: "utf8",
            cwd: root,
            timeout: 180_000,
        },
    );
    if (imports.status !== 0) {
        bad(
            `uv run (${graphifyySpec} + ${mcpSpec}) import failed: ${(imports.stderr || imports.stdout || "").trim() || `exit ${imports.status}`}`,
        );
    } else {
        ok(`uv can import graphify + PyPI package mcp (${graphifyySpec}, ${mcpSpec})`);
    }
} else {
    console.error("skip uv import check because uv is unavailable");
}

console.log("");
console.log(
    "Claude Code reads .mcp.json at the repo root -- the 'graphify' server appears in /mcp; approve it there.",
);
console.log(
    "Cursor does not run Graphify or codegraph. Graphify is the MCP server in root .mcp.json. codegraph is node scripts/codegraph.mjs.",
);
console.log(
    "Launcher: node scripts/graphify-mcp-launcher.mjs (cross-platform) or bash/cmd fallbacks in scripts/",
);
console.log(
    "GitKraken MCP: node scripts/gitkraken-mcp-launcher.mjs -- requires gk auth login",
);

process.exit(failed ? 1 : 0);
