// The platform packages mirror each other (contributing/architecture.md § The mirror rule): a
// folder two platforms have holds the same file names, a file only one platform needs is listed
// below with its reason, and a platform's measure is its `<unit>-measure.ts`, implementing core's
// `<Unit>Measure`.
//
//   node scripts/primitives-mirror.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { type Finding, unexempted } from "./exemptions.ts";
import { PLATFORM_PACKAGES } from "./platforms.ts";

const BUCKETS = ["components", "foundation"];
/** Files each folder keeps for itself: its entry, and its types, which follow its platform. */
const OWN = (folder: string, file: string) => file === "index.ts" || file === `${folder}-types.ts`;
const CORE_MEASURE =
	/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+"@sohedra\/primitives-core\/foundation\/([a-z-]+)"/g;

const todo = "todo: not mirrored yet; mirror it or give the platform's reason.";
const dom = "The DOM's own: no other platform has this API.";
const noDirection = "todo: the terminal has no DirectionProvider yet.";
const pushedLayout =
	"Lynx pushes each box it lays out, and the indicator's measure reads those reactively: no resize to report.";

/** Files one platform has in a folder another platform has too, keyed `<package>/<path>`. */
const PLATFORM_ONLY: Record<string, string> = {
	...only("primitives-web", "components/popover", todo, [
		"popover-arrow.svelte",
		"popover-attributes.ts",
		"popover-backdrop.svelte",
		"popover-close.svelte",
		"popover-description.svelte",
		"popover-portal.svelte",
		"popover-positioner.svelte",
		"popover-title.svelte",
		"popover-viewport.svelte",
	]),
	...only(
		"primitives-opentui",
		"components/popover",
		"todo: Lynx's Popup still places itself and draws its own layer.",
		["popover-portal.svelte", "popover-positioner.svelte"],
	),
	...only("primitives-opentui", "components/popover", "todo: Lynx's Popover lacks these parts.", [
		"popover-arrow.svelte",
		"popover-backdrop.svelte",
		"popover-close.svelte",
		"popover-description.svelte",
		"popover-title.svelte",
		"popover-viewport.svelte",
	]),
	...only(
		"primitives-web",
		"components/tabs",
		"Data attributes and CSS variables are the web's styling hooks.",
		["tabs-attributes.ts"],
	),
	...only("primitives-web", "components/switch", "Data attributes are the web's styling hooks.", [
		"switch-attributes.ts",
	]),
	...only("primitives-web", "components/tabs", dom, ["tabs-indicator-script.ts"]),
	...only("primitives-web", "components/tabs", pushedLayout, ["tabs-list-layout.svelte.ts"]),
	...only("primitives-opentui", "components/tabs", pushedLayout, ["tabs-list-layout.svelte.ts"]),
	...only(
		"primitives-web",
		"foundation/press",
		"A press held on a button steps NumberField, which only the web has.",
		["press-and-hold-listeners.ts", "press-and-hold.svelte.ts"],
	),
	...only(
		"primitives-web",
		"foundation/collection",
		"Data attributes mark an item on the web; a Lynx or terminal part passes the same facts to its registration.",
		["collection-markers.ts"],
	),
	...only("primitives-web", "foundation/collection", todo, ["collection-typeahead.ts"]),
	...only(
		"primitives-web",
		"foundation/composite",
		"Data attributes mark a roving tab stop's root on the web; Lynx and the terminal find none by attribute.",
		["composite-markers.ts"],
	),
	...only(
		"primitives-web",
		"foundation/composite",
		"Keys reach only the focused element on Lynx and in a terminal, so each item makes the tab stop's moves itself (useRovingFocusItem).",
		["composite-roving-root.ts"],
	),
	...only("primitives-web", "foundation/composite", todo, [
		"composite-caret.ts",
		"composite-context.ts",
		"composite-key-stop.ts",
		"composite-scroll.ts",
	]),
	...only(
		"primitives-lynx",
		"foundation/kernel",
		"The terminal's renderer reports every focus move, which its platform hears where it makes the record.",
		["kernel-focus-record.ts"],
	),
	...only("primitives-web", "foundation/kernel", noDirection, ["kernel-direction.ts"]),
	...only("primitives-lynx", "foundation/kernel", noDirection, ["kernel-direction.ts"]),
	...only("primitives-web", "foundation/kernel", dom, [
		"kernel-csp.ts",
		"kernel-dom.ts",
		"kernel-native-reveal.ts",
		"kernel-pointer-capture.ts",
		"kernel-scrollbar.ts",
		"kernel-shadow-dom.ts",
		"kernel-ssr-safe-props.ts",
		"kernel-synthetic-click.ts",
		"kernel-tabbable.ts",
		"kernel-user-agent.ts",
		"kernel-visually-hidden.ts",
	]),
	...only(
		"primitives-web",
		"foundation/kernel",
		"todo: Lynx announces with lynx.accessibilityAnnounce; give it this role's name.",
		["kernel-live-region.ts"],
	),
	...only("primitives-web", "foundation/kernel", todo, [
		"kernel-attachment-props.ts",
		"kernel-change-details.ts",
		"kernel-claim.svelte.ts",
		"kernel-event.ts",
		"kernel-focus-queue.ts",
		"kernel-focus-record.ts",
		"kernel-merged-props.ts",
		"kernel-order.ts",
		"kernel-part.svelte",
		"kernel-placed-style.ts",
		"kernel-ref.ts",
		"kernel-state-attributes.ts",
		"kernel-style.ts",
	]),
	...only(
		"primitives-lynx",
		"foundation/kernel",
		"Lynx answers a layout read only asynchronously; this keeps the boxes it pushes, so a read is immediate and reactive.",
		["kernel-layout.svelte.ts"],
	),
	...only(
		"primitives-lynx",
		"foundation/kernel",
		"The binding gives each handler its own event object; this makes one tap one object again.",
		["kernel-tap.ts"],
	),
	...only(
		"primitives-web",
		"foundation/dismiss",
		"A terminal hands every key to the app's listeners before the focused element: Escape is answered there, not on the popup or a trigger.",
		["dismiss-popup.ts", "dismiss-trigger.ts"],
	),
	...only("primitives-web", "foundation/dismiss", todo, [
		"dismiss-inside-marker.ts",
		"dismiss-press-target.ts",
	]),
	...only("primitives-web", "foundation/portal", todo, [
		"portal-context.ts",
		"portal-elements.svelte.ts",
		"portal-focus.svelte.ts",
		"portal-move.svelte.ts",
	]),
	...only("primitives-web", "foundation/position", dom, ["position-viewport-size.ts"]),
	...only(
		"primitives-web",
		"foundation/position",
		"todo: a modal popup on Lynx needs a scroll lock of its own.",
		[
			"position-page-scroll-lock.svelte.ts",
			"position-scroll-lock.ts",
			"position-anchored-scroll-lock.svelte.ts",
		],
	),
	...only("primitives-web", "foundation/position", todo, [
		"position-anchored-arrow.svelte",
		"position-anchored-positioner.svelte",
		"position-anchored-viewport.svelte",
		"position-attributes.ts",
		"position-cursor-tracking.svelte.ts",
		"position-popup-layout-store.svelte.ts",
		"position-positioner-style.ts",
		"position-positioner.svelte.ts",
		"position-viewport.svelte.ts",
	]),
};

/** The exemptions for `files` in one package's folder, each with `reason`. */
function only(
	pkg: string,
	folder: string,
	reason: string,
	files: string[],
): Record<string, string> {
	return Object.fromEntries(files.map((file) => [`${pkg}/src/${folder}/${file}`, reason]));
}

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
					.filter(([, other]) => !other.includes(file))
					.map(([other]) => other);
				if (missing.length === 0) continue;
				const key = `${pkg}/src/${folder}/${file}`;
				findings.push({
					key,
					message: `packages/${key}: ${missing.join(" and ")} ${missing.length > 1 ? "have" : "has"} ${folder} but no ${file}. Mirror it under that name, or list it in scripts/primitives-mirror.ts with the platform's reason.`,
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
						key: `${pkg}/role:${file}`,
						message: `${path}: a measure implements core's ${expected}, imported from @sohedra/primitives-core/foundation/${unit}.`,
					});
				}
				for (const { name, unit: from } of isMeasure ? [] : found) {
					findings.push({
						key: `${pkg}/role:${file}`,
						message: `${path}: it implements core's ${name}, so it is the measure: foundation/${from}/${from}-measure.ts.`,
					});
				}
			}
			if (files.includes(`${unit}-watch.ts`) && !files.includes(`${unit}-measure.ts`)) {
				findings.push({
					key: `${pkg}/role:${unit}-watch.ts`,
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
		PLATFORM_ONLY,
		"scripts/primitives-mirror.ts",
	);
}

/** How many listed files are today's mismatches, still to mirror. */
export function mirrorTodos(): number {
	return Object.values(PLATFORM_ONLY).filter((reason) => reason.startsWith("todo:")).length;
}

if (import.meta.main) {
	const problems = checkPrimitivesMirror(".");
	const listed = Object.keys(PLATFORM_ONLY).length;
	console.log(`${listed} platform-only files listed, ${mirrorTodos()} of them still to mirror.`);
	for (const problem of problems) console.log(`- ${problem}`);
	process.exitCode = problems.length > 0 ? 1 : 0;
}
