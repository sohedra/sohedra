// The engine of Lynx 4.2 can't read a zero BigInt back from the main thread's bytecode, and the whole
// script fails to load: the main thread's script makes each `0n` as it runs, with `BigInt(0)`. The
// background, and every other BigInt literal, stay as written.

import { beforeAll, describe, expect, it } from "@rstest/core";
import * as acorn from "acorn";

import { scriptsOf } from "../build-app.ts";
import type { AppBuild } from "../build-app.ts";
import { startDevicePage } from "../device-threads.ts";
import { sharedBuild } from "../shared-build.ts";

let build: AppBuild;

beforeAll(async () => {
	build = await sharedBuild("production", "bigint-zero");
}, 180_000);

/** A node of acorn's tree, as far as this reads it. */
interface Node {
	type: string;
	value?: unknown;
	callee?: Node;
	name?: string;
	arguments?: Node[];
}

/** The BigInt literals of a script, by value, and how many `BigInt(0)` calls it has. */
function bigInts(code: string): { literals: string[]; zeroCalls: number } {
	const literals: string[] = [];
	let zeroCalls = 0;
	const visit = (value: unknown): void => {
		if (Array.isArray(value)) {
			value.forEach(visit);
			return;
		}
		if (typeof value !== "object" || value === null) return;
		const node = value as Node;
		if (node.type === "Literal" && typeof node.value === "bigint")
			literals.push(String(node.value));
		if (
			node.type === "CallExpression" &&
			node.callee?.name === "BigInt" &&
			node.arguments?.[0]?.value === 0
		)
			zeroCalls++;
		for (const child of Object.values(node)) visit(child);
	};
	visit(acorn.parse(code, { ecmaVersion: "latest", sourceType: "script" }));
	return { literals, zeroCalls };
}

describe("a 0n", () => {
	it("is BigInt(0) in the main thread's script: the component's script, markup and main-thread function", () => {
		expect(build.error + build.messages).toBe("");
		const { literals, zeroCalls } = bigInts(scriptsOf(build).mainThread);
		expect(literals).not.toContain("0");
		// The prop's default, `-0n` (its `-` stays), the markup's and the main-thread function's.
		expect(zeroCalls).toBe(4);
	});

	it("stays as written on the background, and so does every other BigInt literal", () => {
		const { mainThread, background } = scriptsOf(build);
		expect(bigInts(background).literals).toContain("0");
		expect(bigInts(mainThread).literals.toSorted()).toEqual(["1", "64"]);
	});

	it("keeps its value, in the first frame and on the background", async () => {
		const { page } = startDevicePage(scriptsOf(build));
		try {
			const texts = ["0 0 18446744073709551616"];
			expect(page.engine.texts()).toEqual(texts);
			await page.settle();
			expect(page.errors.map(String)).toEqual([]);
			expect(page.engine.texts()).toEqual(texts);
		} finally {
			page.dispose();
		}
	});
});
