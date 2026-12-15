// The repository's GitHub Actions workflows keep the rules of AGENTS.md § Git and GitHub that
// zizmor, which CI runs on them, does not check: read-only permissions at the top unless a job asks
// for more, only the actions the repository allows, each pinned by its commit with the version in a
// comment, a time limit on every job, and npm publishing only through trusted publishing, without a
// token. A workflow that runs some jobs only for a draft and cancels older runs keys its concurrency
// group on the draft flag: marking a pull request ready right after a push starts a draft's run and
// a ready one's at once, and in one group the later cancels the other. zizmor refuses
// `pull_request_target` and a pull request's text in a shell command.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parse } from "yaml";

const FOLDER = ".github/workflows";
/** `owner/repo` or `owner/repo/path`, at a full commit SHA. */
const PINNED = /^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/;
const VERSION_COMMENT = /#\s*v\d/;
const NPM_TOKENS = /\b(?:NPM_TOKEN|NODE_AUTH_TOKEN)\b/;
/** What a job's `if` reads to run only for a draft, or only for a ready pull request. */
const DRAFT = "github.event.pull_request.draft";
/**
 * The actions the repository's settings allow (Settings → Actions → General): GitHub's own, and
 * these, each at its commit. GitHub refuses a run that names any other before a job starts.
 */
const ALLOWED = [/^actions\//, /^github\//, "pnpm/setup@731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1"];

interface Job {
	if?: unknown;
	"timeout-minutes"?: unknown;
	uses?: string;
}

interface Workflow {
	permissions?: unknown;
	concurrency?: unknown;
	jobs?: Record<string, Job>;
}

/** Whether `permissions` reads at most the repository's contents. */
function readOnly(permissions: unknown): boolean {
	if (permissions === null || typeof permissions !== "object") return false;
	return Object.entries(permissions).every(
		([scope, level]) => level === "none" || (scope === "contents" && level === "read"),
	);
}

/** The line of each `uses:` in `text`, with its value, in order. */
function usesLines(text: string): { uses: string; line: string }[] {
	return text
		.split("\n")
		.map((line) => ({ uses: /^\s*(?:-\s+)?uses:\s*(\S+)/.exec(line)?.[1], line }))
		.filter((entry): entry is { uses: string; line: string } => entry.uses !== undefined);
}

/** What is wrong with the workflows of the repository in `root`. */
export function checkWorkflows(root: string): string[] {
	const problems: string[] = [];
	const folder = join(root, FOLDER);
	const files = existsSync(folder)
		? readdirSync(folder).filter((name) => /\.ya?ml$/.test(name))
		: [];

	for (const name of files) {
		const file = `${FOLDER}/${name}`;
		const text = readFileSync(join(folder, name), "utf8");
		// Boundary: YAML has no type; a workflow has this shape.
		const workflow = (parse(text) ?? {}) as Workflow;

		if (!readOnly(workflow.permissions)) {
			problems.push(
				`${file} needs "permissions: contents: read" at its top. A job that needs more asks for it itself.`,
			);
		}
		// Every `uses:` as written, its comment included: the parsed YAML drops comments.
		for (const { uses, line } of usesLines(text)) {
			if (uses.startsWith("./")) continue;
			if (!PINNED.test(uses) || !VERSION_COMMENT.test(line)) {
				problems.push(
					`${file}: pin ${uses} by its full commit SHA, with the version in a comment ("owner/action@<sha> # v1.2.3"). A tag can be moved.`,
				);
			} else if (
				!ALLOWED.some((allowed) =>
					typeof allowed === "string" ? uses === allowed : allowed.test(uses),
				)
			) {
				problems.push(
					`${file}: ${uses} is not among the actions this repository allows (actions/*, github/* and pnpm/setup at its pinned commit), so GitHub would refuse the run. Use one of them, or ask the maintainer to allow it in Settings → Actions.`,
				);
			}
		}
		for (const [id, job] of Object.entries(workflow.jobs ?? {})) {
			// A job that calls another workflow takes that workflow's time limits.
			if (job.uses === undefined && typeof job["timeout-minutes"] !== "number") {
				problems.push(`${file}: give job "${id}" a timeout-minutes.`);
			}
		}
		// Boundary: YAML has no type; `concurrency` is a group's name or an object.
		const concurrency = (workflow.concurrency ?? {}) as {
			group?: unknown;
			"cancel-in-progress"?: unknown;
		};
		const cancel = concurrency["cancel-in-progress"];
		const cancels = cancel !== undefined && cancel !== false && cancel !== "false";
		const byDraft = Object.values(workflow.jobs ?? {}).some(
			(job) => typeof job.if === "string" && job.if.includes(DRAFT),
		);
		const group = typeof concurrency.group === "string" ? concurrency.group : "";
		if (cancels && byDraft && !group.includes(DRAFT)) {
			problems.push(
				`${file} runs some jobs only for a draft and cancels older runs, but its concurrency group doesn't include ${DRAFT}: marking a pull request ready right after a push starts both runs, and the draft's can cancel the ready one's. Add the draft flag to the group, as ci.yml does.`,
			);
		}
		if (NPM_TOKENS.test(text)) {
			problems.push(
				`${file} uses an npm token. Publish to npm through trusted publishing only, which needs none.`,
			);
		}
	}

	return problems;
}
