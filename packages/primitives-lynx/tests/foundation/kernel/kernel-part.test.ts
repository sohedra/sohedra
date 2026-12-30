// Part's merge on Lynx: which of its own props a user overrides and which stay, the order of styles
// and handlers, and hiding, which no style of the user's undoes.
import { fireEvent, render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import KernelPart from "./fixtures/kernel-part.svelte";

const BOX = { left: 0, top: 0, width: 10, height: 10 };

describe("Part", () => {
	it("lets the user's attributes replace its own, and keeps those in after", async () => {
		await render(KernelPart, {
			props: { user: { "accessibility-label": "user", "event-through": true } },
		});
		const part = screen.getByTestId("part");
		expect(part.attribute("accessibility-label")).toBe("user");
		expect(part.attribute("event-through")).toBe(false);
	});

	it("puts the user's style after its own and before that of after", async () => {
		await render(KernelPart, { props: { user: { style: "top: 2px; left: 2px" } } });
		expect(screen.getByTestId("part")).toHaveStyle({ top: "2px", left: "3px" });
	});

	it("keeps its own class beside the user's", async () => {
		await render(KernelPart, { props: { user: { class: ["a", { b: true }] } } });
		expect(screen.getByTestId("part").attribute("class")).toBe("a b own");
	});

	it("hides whatever the user's style says", async () => {
		await render(KernelPart, { props: { hidden: true, user: { style: "display: flex" } } });
		expect(screen.queryByTestId("part")).toBeNull();
	});

	it("runs the user's handler of an event it hears too, then its own", async () => {
		const heard: string[] = [];
		const onlayoutchange = () => heard.push("user");
		await render(KernelPart, { props: { heard, user: { onlayoutchange } } });
		await fireEvent.layout(screen.getByTestId("part"), BOX);
		expect(heard).toEqual(["user", "own"]);
	});
});
