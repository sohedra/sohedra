import { LineNumberRenderable, Renderable, TextRenderable } from "@opentui/core";
import type { BaseRenderable, TextNodeRenderable } from "@opentui/core";
import { expect, it } from "vitest";

import { ElementNode } from "../../../src/elements/element-node.ts";
import type { TreeNode } from "../../../src/elements/tree-node.ts";
import { rendererFixture } from "../../helpers/tree.ts";

const TAGS = ["box", "scrollbox", "text", "b", "span", "line-number", "code"];

/** Numbers that are the same in every run (mulberry32). */
function random(seed: number): (below: number) => number {
	let state = seed;
	return (below) => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return Math.floor((((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32) * below);
	};
}

function childrenOf(node: TreeNode): TreeNode[] {
	const children: TreeNode[] = [];
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		children.push(child);
	}
	return children;
}

/** What our tree says `node` should show, in words. */
function expected(node: ElementNode): unknown[] {
	const children = childrenOf(node).filter((child) => child.kind !== "comment");
	if (node.elementKind.content === "lines") {
		const shown = children.find(
			(child) => child instanceof ElementNode && "lineInfo" in child.renderable!,
		);
		return shown instanceof ElementNode ? [["block", shown.tag, expected(shown)]] : [];
	}
	const parts: unknown[] = [];
	let run: unknown[] = [];
	const endRun = (): void => {
		if (run.some((item) => typeof item !== "string" || item.trim() !== "")) {
			parts.push(["run", run]);
		}
		run = [];
	};
	for (const child of children) {
		if (!(child instanceof ElementNode)) {
			run.push(child.text);
		} else if (child.elementKind.inline) {
			run.push([child.tag, expected(child)]);
		} else {
			endRun();
			parts.push(["block", child.tag, expected(child)]);
		}
	}
	if (node.elementKind.content === "inline") return run;
	endRun();
	return parts;
}

/** What OpenTUI has, in the same words. */
function actual(object: BaseRenderable, tagOf: Map<BaseRenderable, string>): unknown[] {
	const ofTextNodes = (nodes: BaseRenderable[]): unknown[] =>
		nodes.map((node) => {
			const tag = tagOf.get(node);
			if (tag !== undefined) return [tag, ofTextNodes(node.getChildren())];
			// Boundary: the rest of a text's children are text nodes, whose own are strings.
			return ((node as TextNodeRenderable).children as string[]).join("");
		});
	if (object instanceof TextRenderable && tagOf.get(object) !== "code") {
		return ofTextNodes(object.getTextChildren());
	}
	if (tagOf.get(object) === "code") return [];
	const children = object.getChildren();
	const shown = object instanceof LineNumberRenderable ? children.slice(1) : children;
	return shown.map((child) => {
		const tag = tagOf.get(child);
		return tag === undefined ? ["run", actual(child, tagOf)] : ["block", tag, actual(child, tagOf)];
	});
}

it.each(Array.from({ length: 60 }, (_, seed) => seed))(
	"OpenTUI's objects follow any order of changes (seed %i)",
	async (seed) => {
		const pick = random(seed);
		const { renderer, root } = await rendererFixture();
		const loose: TreeNode[] = [];
		const made: TreeNode[] = [];
		const attached = (): TreeNode[] => {
			const nodes: TreeNode[] = [];
			const visit = (node: TreeNode): void => {
				for (const child of childrenOf(node)) {
					nodes.push(child);
					visit(child);
				}
			};
			visit(root);
			return nodes;
		};
		const allows = (parent: TreeNode, node: TreeNode): boolean => {
			if (!(parent instanceof ElementNode)) return parent.kind === "fragment";
			const { content } = parent.elementKind;
			if (node.kind === "comment") return true;
			const isInline = node.kind === "text" || (node as ElementNode).elementKind.inline;
			if (content === "inline") return isInline;
			return content === "runs" || (content === "lines" && !isInline);
		};
		const create = (): TreeNode => {
			const kind = pick(10);
			if (kind < 3) return renderer.createText(["a", "b", " ", "c d"][pick(4)]!);
			if (kind < 4) return renderer.createComment("");
			const element = renderer.createElement(TAGS[pick(TAGS.length)]!);
			for (let count = pick(4); count > 0; count--) {
				const child = renderer.createText(["x", " ", "y"][pick(3)]!);
				if (allows(element, child)) {
					renderer.insert(element, child, null);
				}
			}
			return element;
		};
		for (let step = 0; step < 120; step++) {
			const nodes = attached();
			const containers = [root, ...nodes].filter((node) => node instanceof ElementNode);
			const parent = containers[pick(containers.length)]!;
			const action = pick(10);
			if (action < 5) {
				// New nodes, or ones that were removed before, alone or in a fragment.
				const fragment = renderer.createFragment();
				for (let count = 1 + pick(3); count > 0; count--) {
					const node = loose.length > 0 && pick(3) === 0 ? loose.pop()! : create();
					made.push(node);
					if (allows(parent, node)) {
						renderer.insert(fragment, node, null);
					}
				}
				const siblings = childrenOf(parent);
				renderer.insert(parent, fragment, siblings[pick(siblings.length + 1)] ?? null);
			} else if (action < 7 && nodes.length > 0) {
				const node = nodes[pick(nodes.length)]!;
				const siblings = childrenOf(parent);
				const isInside = node instanceof ElementNode && node.contains(parent);
				if (!isInside && allows(parent, node)) {
					renderer.insert(parent, node, siblings[pick(siblings.length + 1)] ?? null);
				}
			} else if (action < 9 && nodes.length > 0) {
				const node = nodes[pick(nodes.length)]!;
				renderer.remove(node);
				loose.push(node);
			} else {
				const texts = nodes.filter((node) => node.kind === "text");
				if (texts.length > 0) {
					renderer.setText(texts[pick(texts.length)]!, ["z", " ", "", "long"][pick(4)]!);
				}
			}
			if (pick(3) === 0) {
				await Promise.resolve();
			}
			const tagOf = new Map<BaseRenderable, string>();
			for (const node of attached()) {
				if (node instanceof ElementNode && node.renderable !== null) {
					tagOf.set(node.renderable, node.tag);
				}
			}
			expect(actual(root.renderable!, tagOf), `step ${step}`).toEqual(expected(root));
		}
		for (const node of childrenOf(root)) {
			renderer.remove(node);
		}
		await Promise.resolve();
		expect(root.renderable!.getChildren()).toEqual([]);
		const alive = made.filter(
			({ renderable }) => renderable instanceof Renderable && !renderable.isDestroyed,
		);
		expect(alive).toEqual([]);
	},
);
