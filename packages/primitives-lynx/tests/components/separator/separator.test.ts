import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { Separator, type SeparatorProps } from "../../../src/index.js";
import { byId, classesOf, stopsIn } from "../../kit/kit-screen.js";

describe("Separator", () => {
	it("lies across the page unless it is said to stand", async () => {
		const props: SeparatorProps = { "data-testid": "line" };
		const { rerender } = await render(Separator, { props });
		expect(classesOf("line")).toEqual(["ui-orientation-horizontal"]);
		await rerender({ orientation: "vertical" });
		expect(classesOf("line")).toEqual(["ui-orientation-vertical"]);
	});

	it("is no stop for a screen reader", async () => {
		await render(Separator, { props: { "data-testid": "line" } });
		expect(byId("line").attribute("accessibility-element")).toBeUndefined();
		expect(stopsIn(byId("line"))).toEqual([]);
	});
});
