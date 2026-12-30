import { describe, expect, it } from "vitest";

import { type AppProps, drawTooltip } from "../../kit/kit-tooltip.js";

/** Two buttons without a delay of their own. */
const TWO = ["Bold", "Italic"].map((name) => ({ name, trigger: { delay: undefined } }));

const draw = (provider: AppProps["provider"], tips: AppProps["tips"] = TWO) =>
	drawTooltip({ provider, tips });

describe("Tooltip.Provider", () => {
	it("gives its tooltips their `delay`, but for one that has its own", async () => {
		const { hover, leave, wait, isShown } = await draw({ delay: 300, timeout: 0 }, [
			TWO[0]!,
			{ name: "Italic", trigger: { delay: 0 } },
		]);
		await hover("Bold");
		await wait(100);
		expect(isShown("Bold")).toBe(false);
		await wait(300);
		expect(isShown("Bold")).toBe(true);
		await leave();
		await wait(80);
		await hover("Italic");
		expect(isShown("Italic")).toBe(true);
	});

	it("gives its tooltips their `closeDelay`, also once that changes", async () => {
		const { props, act, hover, leave, wait, isShown } = await draw({ delay: 0, closeDelay: 300 });
		await hover("Bold");
		await leave();
		await wait(100);
		expect(isShown("Bold")).toBe(true);
		await wait(350);
		expect(isShown("Bold")).toBe(false);
		props.provider = { delay: 0, closeDelay: 0 };
		await act();
		await hover("Bold");
		await leave();
		await wait(80);
		expect(isShown("Bold")).toBe(false);
	});

	it("opens the next tooltip at once beside an open one, which closes", async () => {
		const { hover, wait, isShown } = await draw({ delay: 150, closeDelay: 1000 });
		await hover("Bold");
		await wait(250);
		await hover("Italic");
		expect([isShown("Bold"), isShown("Italic")]).toEqual([false, true]);
	});

	it("opens the next one at once until `timeout` after the last one closed", async () => {
		const { hover, leave, wait, isShown } = await draw({ delay: 200, timeout: 300 });
		await hover("Bold");
		await wait(300);
		await leave();
		await wait(80);
		expect(isShown("Bold")).toBe(false);
		await hover("Italic");
		expect(isShown("Italic")).toBe(true);
		await leave();
		await wait(450);
		await hover("Bold");
		await wait(50);
		expect(isShown("Bold")).toBe(false);
	});

	it("opens the next one after its own delay without a Provider, and closes the last", async () => {
		const { hover, wait, isShown } = await drawTooltip({
			tips: [
				{ name: "Bold", trigger: { closeDelay: 1000 } },
				{ name: "Italic", trigger: { delay: 300 } },
			],
		});
		await hover("Bold");
		await hover("Italic");
		expect([isShown("Bold"), isShown("Italic")]).toEqual([true, false]);
		await wait(400);
		expect([isShown("Bold"), isShown("Italic")]).toEqual([false, true]);
	});
});
