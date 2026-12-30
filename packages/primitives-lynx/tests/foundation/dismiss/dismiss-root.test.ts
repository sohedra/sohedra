// Dismissal on Lynx: a tap outside closes a popup, and one inside doesn't, whatever became of its target.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import DismissPopover from "./fixtures/dismiss-popover.svelte";

describe("useDismissRoot", () => {
	it("leaves a popup open that the tap opened", async () => {
		const log: string[] = [];
		await render(DismissPopover, { props: { log } });
		await userEvent.tap(screen.getByTestId("ask"));
		expect(screen.queryAllByTestId("alert")).toHaveLength(1);
		expect(log.filter((entry) => entry.startsWith("alert"))).toEqual([]);
	});

	it("leaves a popup open whose tapped content goes with the tap", async () => {
		const log: string[] = [];
		await render(DismissPopover, { props: { log } });
		await userEvent.tap(screen.getByTestId("note"));
		expect(screen.queryAllByTestId("note")).toEqual([]);
		expect(log).toEqual([]);
		await userEvent.tap(screen.getByTestId("page"));
		expect(log).toEqual(["false:outside-press"]);
	});
});
