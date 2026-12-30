import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ProgressOrphan from "./fixtures/progress-orphan.svelte";

describe("A part of a progress out of its place", () => {
	it.each(["Track", "Indicator", "Value", "Label"] as const)(
		"Progress.%s names Progress.Root in its error",
		async (part) => {
			await expect(render(ProgressOrphan, { props: { part } })).rejects.toThrow(
				`<Progress.${part}> must be placed within <Progress.Root>`,
			);
		},
	);
});
