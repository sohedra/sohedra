import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import MeterOrphan from "./fixtures/meter-orphan.svelte";

describe("A part of a meter out of its place", () => {
	it.each(["Track", "Indicator", "Value", "Label"] as const)(
		"Meter.%s names Meter.Root in its error",
		async (part) => {
			await expect(render(MeterOrphan, { props: { part } })).rejects.toThrow(
				`<Meter.${part}> must be placed within <Meter.Root>`,
			);
		},
	);
});
