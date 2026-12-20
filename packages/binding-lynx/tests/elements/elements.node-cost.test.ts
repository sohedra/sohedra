import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "@rstest/core";
import ts from "typescript";

import { ElementTreeBackground } from "../../src/elements/element-tree.bts.ts";
import renderer from "../../src/elements/renderer.bts.ts";
import type { TreeNode } from "../../src/elements/tree-node.bts.ts";

function backgroundRoot(): TreeNode {
	return new ElementTreeBackground({
		ops: () => [],
		call: () => {
			throw new Error("no call expected");
		},
		hold() {},
		letGo() {},
		warn() {},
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

	it.each(["tree-node.bts.ts", "element-node.bts.ts"])(
		"is built from %s without class fields, which an app's bundler would make a call each",
		(file) => {
			const config = ts.getParsedCommandLineOfConfigFile(
				fileURLToPath(new URL("../../tsconfig.bts.json", import.meta.url)),
				{},
				{ ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} },
			);
			const source = readFileSync(new URL(`../../src/elements/${file}`, import.meta.url), "utf8");
			const { outputText } = ts.transpileModule(source, { compilerOptions: config?.options ?? {} });
			const built = ts.createSourceFile(file, outputText, ts.ScriptTarget.Latest);

			const fields: string[] = [];
			const visit = (node: ts.Node): void => {
				if (ts.isPropertyDeclaration(node)) {
					fields.push(node.name.getText(built));
				}
				ts.forEachChild(node, visit);
			};
			visit(built);
			expect(fields).toEqual([]);
		},
	);
});
