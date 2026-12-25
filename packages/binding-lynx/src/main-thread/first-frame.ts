import type { Component } from "svelte";
import { render } from "svelte/server";

import { attributeKind, inputText, writeAttribute } from "../shared/elements/attributes.ts";
import type { SendableValue } from "../shared/elements/attributes.ts";
import { isRowAttribute } from "../shared/elements/list.ts";
import { isInput } from "../shared/elements/tags.ts";
import { readMarkup, readRow } from "../shared/markup.ts";
import type { DrawnNode } from "../shared/markup.ts";
import { Op, writeOp } from "../shared/messages/ops.ts";
import type { UnreadRowOps } from "../shared/messages/ops.ts";

/** The first frame of `component`, the app's server copy: what Svelte's server renders of it. */
export function drawFirstFrame(
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
): { readonly ops: readonly unknown[]; readonly markup: string } {
	const markup = renderedMarkup(component, props);
	return { ops: drawnOps(readMarkup(markup).root), markup };
}

/** The component's markup; empty when it awaits something outside a `pending` snippet's boundary. */
function renderedMarkup(
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
): string {
	try {
		return render(component, { props, transformError: failedWith }).body;
	} catch (error) {
		if (isAwait(error)) return "";
		throw error;
	}
}

/** What a `<svelte:boundary>` gives its `failed` snippet. An `await` in it hasn't failed. */
function failedWith(error: unknown): unknown {
	if (isAwait(error)) throw error;
	return error;
}

/** Whether Svelte threw because the app awaits, which a frame drawn at once can't wait for. */
function isAwait(error: unknown): boolean {
	return error instanceof Error && error.message.includes("await_invalid");
}

/** The ops that make what `page` holds, in the order the background writes them as it mounts the app. */
export function drawnOps(page: DrawnNode): unknown[] {
	const ops: unknown[] = [];
	writeChildren(page, page.children, ops);
	return ops;
}

function writeChildren(parent: DrawnNode, children: readonly DrawnNode[], ops: unknown[]): void {
	for (const child of children) {
		if (parent.tag === "list") {
			writeOp(ops, Op.Row, child.id, unreadRowOps(child));
			for (const [name, value] of child.attributes) {
				if (isRowAttribute(name)) {
					writeAttribute(ops, child.id, "row", name, value);
				}
			}
		} else {
			writeNode(child, ops);
			writeChildren(child, child.children, ops);
		}
		writeOp(ops, Op.Insert, parent.id, child.id, 0);
	}
}

function unreadRowOps(row: DrawnNode): UnreadRowOps {
	return {
		size: row.unread.length,
		read() {
			const ops: unknown[] = [];
			const { id, tag, events } = row;
			const attributes = [...row.attributes].filter(([name]) => !isRowAttribute(name));
			writeNode({ id, tag, text: "", attributes, events }, ops);
			writeChildren(row, readRow(row), ops);
			return ops;
		},
	};
}

/** Writes `node` without what it holds. */
function writeNode(
	{
		id,
		tag,
		text,
		attributes,
		events,
	}: Pick<DrawnNode, "id" | "tag" | "text" | "events"> & {
		readonly attributes: Iterable<readonly [name: string, value: SendableValue]>;
	},
	ops: unknown[],
): void {
	if (tag === "") {
		writeOp(ops, Op.CreateText, id, text);
	} else {
		writeOp(ops, Op.CreateElement, id, tag);
	}
	for (const [name, value] of attributes) {
		const kind = attributeKind(name, tag, false);
		// The background never sets `reuse-identifier`, so Lynx has it from the first frame alone.
		writeAttribute(ops, id, kind === "unused" ? "plain" : kind, name, value);
	}
	const firstText = isInput(tag) ? inputText(new Map(attributes)) : "";
	if (firstText !== "") {
		writeOp(ops, Op.SetFirstValue, id, firstText);
	}
	for (const { bindType, name } of events) {
		writeOp(ops, Op.Listen, id, bindType, name);
	}
}
