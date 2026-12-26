// The platform packages mirror each other (packages/primitives-core/ARCHITECTURE.md § The mirror
// rule): a folder two platforms have holds the same file names, a file only one platform needs is listed
// under "mirror" in its package's exemptions.json with its reason, and a platform's measure is its
// `<unit>-measure.ts`, implementing core's `<Unit>Measure`. Only the terminal lacks the files of styling
// hooks, `<x>-attributes.ts`.
//
//   node scripts/primitives-mirror.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { type Finding, listedIn, packageExemptions, unexempted } from "./exemptions.ts";
import { PLATFORM_PACKAGES } from "./platforms.ts";

const BUCKETS = ["components", "foundation"];
/** Files each folder keeps for itself: its entry, and its types, which follow its platform. */
const OWN = (folder: string, file: string) => file === "index.ts" || file === `${folder}-types.ts`;
/** A terminal has no styling hooks, so no file of theirs. */
const HAS_NO_HOOKS = (pkg: string, file: string) =>
	pkg === "primitives-opentui" && file.endsWith("-attributes.ts");
const CORE_MEASURE =
	/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+"@sohedra\/primitives-core\/foundation\/([a-z-]+)"/g;

/** The files directly in `dir`. */
function filesIn(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => entry.name);
}

/** Each platform package's folders, as `<bucket>/<name>`, with their files. */
function folders(root: string): Map<string, Map<string, string[]>> {
	const byFolder = new Map<string, Map<string, string[]>>();
	for (const pkg of PLATFORM_PACKAGES) {
		for (const bucket of BUCKETS) {
			const dir = join(root, "packages", pkg, "src", bucket);
			if (!existsSync(dir)) continue;
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				if (!entry.isDirectory()) continue;
				const folder = `${bucket}/${entry.name}`;
				const packages = byFolder.get(folder) ?? new Map<string, string[]>();
				packages.set(pkg, filesIn(join(dir, entry.name)));
				byFolder.set(folder, packages);
			}
		}
	}
	return byFolder;
}

/** A folder two platforms have holds the same file names, its own files aside. */
function mirrorFindings(root: string): Finding[] {
	const findings: Finding[] = [];
	for (const [folder, packages] of folders(root)) {
		if (packages.size < 2) continue;
		const name = folder.split("/")[1]!;
		for (const [pkg, files] of packages) {
			for (const file of files) {
				if (OWN(name, file)) continue;
				const missing = [...packages]
					.filter(([other, theirs]) => !theirs.includes(file) && !HAS_NO_HOOKS(other, file))
					.map(([other]) => other);
				if (missing.length === 0) continue;
				const key = `packages/${pkg}/src/${folder}/${file}`;
				findings.push({
					key,
					message: `${key}: ${missing.join(" and ")} ${missing.length > 1 ? "have" : "has"} ${folder} but no ${file}. Mirror it under that name, or list it under "mirror" in packages/${pkg}/exemptions.json with the platform's reason.`,
				});
			}
		}
	}
	return findings;
}

/** Whether `text` implements `type`: a function returning it, a value of it, or `satisfies` it. */
function implementsType(text: string, type: string): boolean {
	return new RegExp(String.raw`\)\s*:\s*${type}\b|satisfies\s+${type}\b|:\s*${type}\s*=`).test(
		text,
	);
}

/** The core measures `text` implements, with the unit each is imported from. */
function implemented(text: string): { name: string; unit: string }[] {
	return [...text.matchAll(CORE_MEASURE)].flatMap(([, names, unit]) =>
		names!
			.split(",")
			.map((name) => name.replace(/\btype\b/, "").trim())
			.filter((name) => /^[A-Z]\w*Measure$/.test(name) && implementsType(text, name))
			.map((name) => ({ name, unit: unit! })),
	);
}

/**
 * A platform's measure is its `<unit>-measure.ts`, implementing core's `<Unit>Measure` from the
 * unit's entry; a file anywhere in `src/` that implements a core measure under another name fails,
 * and so does a watch without its measure.
 */
function roleFindings(root: string): Finding[] {
	const findings: Finding[] = [];
	for (const [folder, packages] of folders(root)) {
		const [bucket, unit] = folder.split("/") as [string, string];
		const expected = `${unit.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase())}Measure`;
		for (const [pkg, files] of packages) {
			const dir = join(root, "packages", pkg, "src", folder);
			for (const file of files) {
				const path = `packages/${pkg}/src/${folder}/${file}`;
				const found = implemented(readFileSync(join(dir, file), "utf8"));
				const isMeasure = bucket === "foundation" && file === `${unit}-measure.ts`;
				if (
					isMeasure &&
					!found.some(({ name, unit: from }) => name === expected && from === unit)
				) {
					findings.push({
						key: `packages/${pkg}/role:${file}`,
						message: `${path}: a measure implements core's ${expected}, imported from @sohedra/primitives-core/foundation/${unit}.`,
					});
				}
				for (const { name, unit: from } of isMeasure ? [] : found) {
					findings.push({
						key: `packages/${pkg}/role:${file}`,
						message: `${path}: it implements core's ${name}, so it is the measure: foundation/${from}/${from}-measure.ts.`,
					});
				}
			}
			if (files.includes(`${unit}-watch.ts`) && !files.includes(`${unit}-measure.ts`)) {
				findings.push({
					key: `packages/${pkg}/role:${unit}-watch.ts`,
					message: `packages/${pkg}/src/${folder}/${unit}-watch.ts: a watch runs core again over a measure; add ${unit}-measure.ts.`,
				});
			}
		}
	}
	return findings;
}

/** What breaks the mirror rule in `root`, after the listed exemptions. */
export function checkPrimitivesMirror(root: string): string[] {
	return unexempted(
		[...mirrorFindings(root), ...roleFindings(root)],
		packageExemptions(root, PLATFORM_PACKAGES, "mirror"),
		listedIn("scripts/primitives-mirror.ts"),
	);
}

if (import.meta.main) {
	const problems = checkPrimitivesMirror(".");
	const reasons = Object.values(packageExemptions(".", PLATFORM_PACKAGES, "mirror"));
	const todos = reasons.filter((reason) => reason.startsWith("todo:")).length;
	console.log(`${reasons.length} platform-only files listed, ${todos} of them still to mirror.`);
	for (const problem of problems) console.log(`- ${problem}`);
	process.exitCode = problems.length > 0 ? 1 : 0;
}
