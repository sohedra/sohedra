// The passes: every edit a component needs before Svelte compiles it, in one go. The
// component is parsed once, each pass reads that one syntax tree and returns edits against the
// text as written, the edits are applied together, and one source map comes out. A pass never
// sees what another wrote, so a function's id, an error's place and the map all come from the
// author's text, whichever passes ran.

import path from "node:path";

import type { ComponentAst } from "../../svelte/build/index.ts";
import type { Thread } from "../../wire/index.ts";
import { NO_FILLS } from "../checks/fills-store.ts";
import type { ModuleFills } from "../checks/fills-store.ts";
import type { BuildWarning } from "../diagnostics/messages.ts";
import { componentFunctions } from "../main-thread-functions/script.ts";
import { applyEdits, pieceMap, pieceText } from "../source-map/edits.ts";
import type { Piece } from "../source-map/edits.ts";
import type { SourceMap } from "../source-map/maps.ts";
import { appChecks } from "./app-checks.ts";
import { bareAttributes } from "./bare-attributes.ts";
import { deferredRows } from "./deferred-rows.ts";
import { effectImports } from "./effect-imports.ts";
import { eventSpellings } from "./event-spellings.ts";
import { firstFrameEvents } from "./first-frame-events.ts";
import { listItemKeys } from "./list-item-keys.ts";
import type { Pass, PassContext } from "./pass.ts";
import { privateBrandChecks } from "./private-brand-checks.ts";
import { copiedTypeScript, nodeTypeStripper, stripMainThreadTypes } from "./strip-types.ts";
import { svelteOptions } from "./svelte-options.ts";
import { threadBranchHandlers } from "./thread-branch-handlers.ts";
import { threadBranches } from "./thread-branches.ts";
import { threadFlagReads } from "./thread-flag-reads.ts";

/** What `runPasses` reads. */
interface PassesOptions {
	/** The component as written, after its preprocessors. */
	source: string;
	filename: string;
	/** The component's syntax tree, parsed once from `source`. */
	ast: ComponentAst;
	thread: Thread;
	development: boolean;
	/** The module this thread's copy imports Svelte's runtime from, when it is the binding's own. */
	internals?: string | undefined;
	/** The app's folder, which the ids of main-thread functions are made relative to. */
	root: string;
	/** Whether to also return source maps. */
	sourceMap: boolean;
	/** The module of the custom renderer, which background components import. */
	renderer?: string | undefined;
	/** Check the component as the app's own code (`PassContext.checks`). */
	checks?: boolean | undefined;
}

/** A component ready for Svelte's compiler. */
export interface PassesResult {
	/** The component with every pass's edits. */
	code: string;
	/** From `code` to the component as written. */
	map: SourceMap | undefined;
	/** Where an offset in `code` is in the component as written. */
	locate: (offset: number) => number;
	/** What follows the compiled module (the main thread's registrations), and its map. */
	registrations: { code: string; map: SourceMap | undefined };
	/** The ids of the component's main-thread functions, in source order. */
	functionIds: string[];
	/** The warnings the passes add. */
	warnings: BuildWarning[];
	/** The reads that wait on a fill, and the fills the component imports. */
	fills: ModuleFills;
}

/** The checks first, then the rewrites. */
const PASSES: readonly Pass[] = [
	svelteOptions,
	eventSpellings,
	bareAttributes,
	firstFrameEvents,
	effectImports,
	listItemKeys,
	appChecks,
	privateBrandChecks,
	threadBranchHandlers,
	threadFlagReads,
	threadBranches,
	deferredRows,
];

/** Run every pass over the component and apply what they return. */
export function runPasses(options: PassesOptions): PassesResult {
	const { source, filename, sourceMap } = options;
	const context: PassContext = { ...options, warnings: [], fills: NO_FILLS };
	const edits = PASSES.flatMap((pass) => pass(context));
	const functions = componentFunctions(options);
	edits.push(...(functions?.edits ?? []));
	const name = path.basename(filename);
	const edited = applyEdits(source, edits);
	const pieces: Piece[] = functions?.registrations ?? [];
	// The main-thread functions follow Svelte's JavaScript, read as JavaScript: copied without their
	// types, where they have any.
	const { ast } = options;
	let registrations = pieceText(source, pieces);
	if (pieces.length > 0) {
		const copies = pieces.flatMap((piece) => ("copy" in piece ? [piece.copy] : []));
		const copied = copiedTypeScript([ast.instance, ast.module, ast.fragment], copies);
		if (copied.typed)
			registrations = stripMainThreadTypes(registrations, {
				strip: nodeTypeStripper(),
				source: { file: filename, text: source },
				unsupported: copied.unsupported,
			});
	}
	return {
		code: edited.code,
		map: sourceMap ? edited.map(name) : undefined,
		locate: edited.locate,
		registrations: {
			code: registrations,
			map: sourceMap && pieces.length > 0 ? pieceMap({ source, pieces, name }) : undefined,
		},
		functionIds: functions?.ids ?? [],
		warnings: context.warnings,
		fills: context.fills,
	};
}
