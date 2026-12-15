// Exemptions from a repository check: each says why its case is right, or starts with "todo:" for a
// known violation still to fix. An exemption that no longer matches a problem fails, so the list
// only shrinks. A primitives package keeps its own in its `exemptions.json`, one object per check.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A problem a check found, under the key an exemption names. */
export interface Finding {
	key: string;
	message: string;
}

/** Each package's exemptions from `check`, keyed `packages/<package>/<path>`. */
export function packageExemptions(
	root: string,
	packages: readonly string[],
	check: string,
): Record<string, string> {
	return Object.fromEntries(
		packages.flatMap((pkg) => {
			const file = join(root, "packages", pkg, "exemptions.json");
			if (!existsSync(file)) return [];
			// Boundary: JSON has no type; `unexempted` fails a reason that is empty.
			const lists = JSON.parse(readFileSync(file, "utf8")) as Record<
				string,
				Record<string, string> | undefined
			>;
			return Object.entries(lists[check] ?? {}).map(([path, reason]) => [
				`packages/${pkg}/${path}`,
				reason,
			]);
		}),
	);
}

/** The file that lists a package's exemption under `key`, or `where` for any other. */
export function listedIn(where: string): (key: string) => string {
	return (key) => {
		const pkg = /^packages\/[^/]+\//.exec(key)?.[0];
		return pkg === undefined ? where : `${pkg}exemptions.json`;
	};
}

/** The messages of `findings` that no exemption covers, and one for each exemption left unused. */
export function unexempted(
	findings: Finding[],
	exemptions: Record<string, string>,
	where: string | ((key: string) => string),
): string[] {
	const file = typeof where === "string" ? () => where : where;
	const used = new Set<string>();
	const problems: string[] = [];
	for (const { key, message } of findings) {
		if (key in exemptions) {
			used.add(key);
		} else {
			problems.push(message);
		}
	}
	for (const [key, reason] of Object.entries(exemptions)) {
		if (reason.trim() === "") {
			problems.push(
				`${file(key)}: give the exemption for ${key} a reason, or "todo: <what to fix>".`,
			);
		} else if (!used.has(key)) {
			problems.push(`${file(key)}: ${key} has nothing to exempt any more. Remove its exemption.`);
		}
	}
	return problems;
}
