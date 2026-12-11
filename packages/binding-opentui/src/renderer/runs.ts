// Text outside a `<text>`, as on the web: each run of text and inline elements between two block
// elements goes into one anonymous `<text>`, the way a browser wraps a run of text in a flex
// container in an anonymous flex item. A run of white space alone gets none.

import { TextRenderable } from "@opentui/core";
import type { BaseRenderable, Renderable, TextNodeRenderable } from "@opentui/core";

import type { OpenTUINode } from "./node.ts";
import { disown, isInline, own } from "./tree.ts";

/** A run of text and inline elements, and the block renderable that follows it, if any. */
interface Run {
	items: OpenTUINode[];
	before: BaseRenderable | null;
}

/** Whether a text shows nothing in a run of its own. */
export function isBlank(text: string | null): boolean {
	return text === null || text.trim() === "";
}

function showsText(run: Run): boolean {
	return run.items.some((item) => item.kind === "element" || !isBlank(item.data));
}

/** The runs of `container`'s children, across fragments, in order. */
function runsOf(container: OpenTUINode): Run[] {
	const runs: Run[] = [];
	let items: OpenTUINode[] = [];
	const visit = (parent: OpenTUINode): void => {
		for (let child = parent.first; child; child = child.next) {
			if (child.kind === "fragment") visit(child);
			else if (!child.renderable) continue;
			else if (isInline(child)) items.push(child);
			else {
				if (items.length > 0) runs.push({ items, before: child.renderable });
				items = [];
			}
		}
	};
	visit(container);
	if (items.length > 0) runs.push({ items, before: null });
	return runs;
}

/**
 * Gives `container`'s runs their anonymous `<text>`s again, after a change to its children or to
 * whether a text of a run is blank. Its block children are in place; each `<text>` goes before the
 * block that follows its run. The `<text>`s it had are used again in order, and the rest destroyed.
 */
export function regroup(container: OpenTUINode): void {
	// Boundary: a container of runs is a block element, whose OpenTUI object is a renderable.
	const parent = container.renderable as Renderable;
	const had = container.runs ?? [];
	const kept: TextRenderable[] = [];
	for (const run of runsOf(container)) {
		if (!showsText(run)) continue;
		const text = had[kept.length] ?? new TextRenderable(parent.ctx, {});
		own(text, container);
		// Boundary: an inline item's OpenTUI object is a text node.
		text.textNode.children = run.items.map((item) => item.renderable as TextNodeRenderable);
		if (run.before) parent.insertBefore(text, run.before as Renderable);
		else parent.add(text);
		kept.push(text);
	}
	for (const text of had.slice(kept.length)) {
		text.clear();
		parent.remove(text);
		disown(text);
		text.destroyRecursively();
	}
	container.runs = kept.length > 0 ? kept : null;
}
