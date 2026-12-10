// Renovate keeps each peer of a binding on the Dependency Dashboard, by a list of names written by
// hand in .github/renovate.json. A peer missing from it would have its dev copy merged past the peer
// range, so each binding's list must equal its peers.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { BINDINGS } from "./platforms.ts";

const CONFIG = ".github/renovate.json";

/** What is wrong with Renovate's peer lists in the repository in `root`. */
export function checkRenovate(root: string): string[] {
	// Boundary: JSON has no type; Renovate's config has this shape.
	const config = JSON.parse(readFileSync(join(root, CONFIG), "utf8")) as {
		packageRules?: { matchFileNames?: string[]; matchPackageNames?: string[] }[];
	};
	return BINDINGS.flatMap(({ folder }) => {
		const file = `${folder}/package.json`;
		// Boundary: JSON has no type; only the peers are read.
		const manifest = JSON.parse(readFileSync(join(root, file), "utf8")) as {
			peerDependencies?: Record<string, string>;
		};
		const listed = new Set(
			config.packageRules?.find((rule) => rule.matchFileNames?.includes(file))?.matchPackageNames,
		);
		const peers = new Set(Object.keys(manifest.peerDependencies ?? {}));
		const missing = [...peers].filter((name) => !listed.has(name));
		const extra = [...listed].filter((name) => !peers.has(name));
		if (missing.length === 0 && extra.length === 0) return [];
		return [
			`Renovate's peer list in ${CONFIG} doesn't match the peers of ${file} (missing: ${missing.join(", ") || "none"}; not peers: ${extra.join(", ") || "none"}). Make the peer rule's matchPackageNames list each peer.`,
		];
	});
}
