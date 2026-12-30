import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DrawerIndented from "./fixtures/drawer-indented.svelte";

describe("Drawer.Provider", () => {
	it("indents the app while any drawer in it is open", async () => {
		const { props, act, boxOf, linesOf } = await drawScreen(DrawerIndented, {
			left: false,
			right: false,
		});
		expect(boxOf("app")[0]).toBe(0);
		expect(linesOf("behind")).toEqual(["flat"]);
		props.left = true;
		await act();
		expect(boxOf("app")[0]).toBe(2);
		expect(linesOf("behind")).toEqual(["deep"]);
		props.right = true;
		await act();
		props.left = false;
		await act();
		expect(boxOf("app")[0]).toBe(2);
		props.right = false;
		await act();
		expect(boxOf("app")[0]).toBe(0);
	});

	it("doesn't count a drawer that goes while it is open", async () => {
		const { props, act, boxOf } = await drawScreen(DrawerIndented, { left: true, right: false });
		expect(boxOf("app")[0]).toBe(2);
		props.hasLeft = false;
		await act();
		expect(boxOf("app")[0]).toBe(0);
	});

	it("is not needed by the parts that indent, which stay flat without it", async () => {
		const { boxOf, linesOf } = await drawScreen(DrawerIndented, {
			left: true,
			right: false,
			hasProvider: false,
		});
		expect(boxOf("app")[0]).toBe(0);
		expect(linesOf("behind")).toEqual(["flat"]);
	});
});
