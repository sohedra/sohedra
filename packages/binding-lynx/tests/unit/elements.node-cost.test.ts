import { fileURLToPath } from "node:url";

import { describe, expect, it } from "@rstest/core";
import * as ts from "typescript/ast";
import { API } from "typescript/sync";

import { ElementTreeBackground } from "../../src/background/elements/element-tree.ts";
import renderer from "../../src/background/elements/renderer.ts";
import type { TreeNode } from "../../src/background/elements/tree-node.ts";

function backgroundRoot(): TreeNode {
	return new ElementTreeBackground({
		ops: () => [],
		call: () => {
			throw new Error("no call expected");
		},
		keep() {},
		forget() {},
		observe() {},
		warnings: null,
		report() {},
	}).root;
}

/** Counts reads of `node.tree`, which `idAfter` makes for each sibling it walks. */
function countTreeReads(node: TreeNode, reads: { count: number }): void {
	let tree = node.tree;
	Object.defineProperty(node, "tree", {
		get: () => {
			reads.count++;
			return tree;
		},
		set: (value: TreeNode["tree"]) => {
			tree = value;
		},
	});
}

describe("A node's cost", () => {
	it("is linear when a subtree goes on the page: children go last without a sibling walk", () => {
		const list = renderer.createElement("view");
		const reads = { count: 0 };
		for (let index = 0; index < 1000; index++) {
			const row = renderer.createElement("view");
			countTreeReads(row, reads);
			renderer.insert(list, row, null);
		}

		renderer.insert(backgroundRoot(), list, null);

		// At least one for each: without a read the count would say nothing.
		expect(reads.count).toBeGreaterThanOrEqual(1000);
		expect(reads.count).toBeLessThan(2000);
	});

	it("holds no collections until something is set", () => {
		const nodes = [
			renderer.createElement("view"),
			renderer.createText("t"),
			renderer.createComment(""),
		];

		for (const node of nodes) {
			const held = Object.values(node).filter(
				(value) => value instanceof Map || Array.isArray(value),
			);
			expect(held).toEqual([]);
		}
	});

	it.each(["tree-node.ts", "element-node.ts"])(
		"is built from %s without class fields, which an app's bundler would make a call each",
		(file) => {
			using api = new API();
			const { options } = api.parseConfigFile(
				fileURLToPath(new URL("../../tsconfig.json", import.meta.url)),
			);
			const { outputText } = api.transpileModuleFromFile(
				fileURLToPath(new URL(`../../src/background/elements/${file}`, import.meta.url)),
				{ compilerOptions: options },
			);
			using built = api.createSourceFile("built.js", outputText);

			const fields: string[] = [];
			const visit = (node: ts.Node): void => {
				if (ts.isPropertyDeclaration(node)) {
					fields.push(node.name.getText());
				}
				node.forEachChild(visit);
			};
			visit(built.sourceFile);
			expect(fields).toEqual([]);
		},
	);
});
