// Prints which experts a branch needs and the files each should read, from its diff against its
// base, for the sohedra-expert-review skill.
//
//   node scripts/expert-scope.ts              The diff against origin/main.
//   node scripts/expert-scope.ts --base main  The diff against another base.
//   node scripts/expert-scope.ts --json       The same plan as JSON, for the skill.
//
// A file reaches the experts whose area holds it: Svelte code and the web primitives reach the
// Svelte expert; the binding, the modules, the Lynx playground and the Lynx primitives reach the
// Lynx expert; the OpenTUI binding, primitives and playground, Svelte with no Lynx in them, the
// Svelte expert. Core and the Lynx binding's Svelte layer reach both, since both platforms run them.
// Tests, docs, CI and pnpm's lock and workspace files reach an expert only alongside a file that
// needs one.

import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";

/** An expert and the files it owns. */
interface Expert {
	name: string;
	owns: (file: string) => boolean;
}

export const EXPERTS: Expert[] = [
	{
		name: "svelte",
		owns: (file) =>
			file.startsWith("packages/primitives-web/") ||
			file.startsWith("packages/primitives-opentui/") ||
			file.startsWith("packages/binding-opentui/") ||
			file.startsWith("playgrounds/opentui/") ||
			(/\.svelte(?:\.[jt]s)?$/.test(file) && !isLynx(file) && !isShared(file)),
	},
	{ name: "lynx", owns: isLynx },
];

/** Files every expert reads: both platforms run them. */
export function isShared(file: string): boolean {
	return (
		file.startsWith("packages/primitives-core/") ||
		file.startsWith("packages/lynx/src/svelte/") ||
		file === "contributing/architecture.md"
	);
}

function isLynx(file: string): boolean {
	return (
		(file.startsWith("packages/lynx/") && !file.startsWith("packages/lynx/src/svelte/")) ||
		file.startsWith("packages/primitives-lynx/") ||
		file.startsWith("modules/") ||
		file.startsWith("playgrounds/lynx/")
	);
}

/** A test, doc, CI or pnpm lock or workspace file: alone, it needs no expert. */
function isRoutine(file: string): boolean {
	return (
		/(?:^|\/)tests\/|\.(?:test|spec)\.[jt]s$|\.md$/.test(file) ||
		file.startsWith(".github/") ||
		file === "pnpm-lock.yaml" ||
		file === "pnpm-workspace.yaml"
	);
}

function changed(root: string, base: string): string[] {
	try {
		return execFileSync("git", ["diff", "--name-only", `${base}...HEAD`], {
			cwd: root,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		})
			.split("\n")
			.filter(Boolean);
	} catch {
		// Like a shallow clone that doesn't have the commit.
		console.error(`Can't diff ${base}...HEAD. Fetch the history it needs, or pass another --base.`);
		process.exit(1);
	}
}

if (import.meta.main) {
	const { values } = parseArgs({
		options: {
			base: { type: "string", default: "origin/main" },
			json: { type: "boolean", default: false },
		},
	});
	const { base, json } = values;
	const files = changed(".", base);
	const plan: { expert: string; base: string; own: string[]; shared: string[] }[] = [];
	for (const { name, owns } of EXPERTS) {
		const own = files.filter(owns);
		const shared = files.filter(isShared);
		if ([...own, ...shared].some((file) => !isRoutine(file))) {
			plan.push({ expert: name, base, own, shared });
		}
	}
	if (json) {
		console.log(JSON.stringify(plan, null, 2));
	} else if (plan.length === 0) {
		console.log("No expert needed: no code Svelte or Lynx sees changed.");
	} else {
		for (const entry of plan) {
			const list = (files: string[], max: number): string =>
				`${files.slice(0, max).join(", ")}${files.length > max ? ", ..." : ""}`;
			console.log(`${entry.expert}-expert, ${base}...HEAD`);
			console.log(`  own (${entry.own.length}): ${list(entry.own, 8)}`);
			console.log(`  shared (${entry.shared.length}): ${list(entry.shared, 5)}`);
		}
	}
}
