import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawPhone } from "../../kit/kit-number-field.js";
import NumberFieldOrphan from "./fixtures/number-field-orphan.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("NumberField's errors and warnings", () => {
	it.each(["Group", "Increment", "Decrement", "Input", "ScrubArea"] as const)(
		"name the root that NumberField.%s needs",
		async (part) => {
			await expect(render(NumberFieldOrphan, { props: { part } })).rejects.toThrow(
				`<NumberField.${part}> must be placed within <NumberField.Root>`,
			);
		},
	);

	it("tell that a new default does nothing", async () => {
		const warned = vi.spyOn(console, "error").mockImplementation(() => {});
		const alsoWarned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { rerender } = await drawPhone({ defaultValue: 1, isRefused: false });
		await rerender({ defaultValue: 2 });
		const told = [...warned.mock.calls, ...alsoWarned.mock.calls].join();
		expect(told).toContain("changing the default value state of an uncontrolled NumberField");
	});
});
