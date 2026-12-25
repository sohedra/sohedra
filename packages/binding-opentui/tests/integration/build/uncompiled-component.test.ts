import { expect, it } from "vitest";

import { render } from "../../../src/index.ts";
import { testRenderer } from "../../helpers/app.ts";

it("render() of a file that nothing compiled says how to compile it", async () => {
	const { renderer } = await testRenderer();
	// Boundary: a runtime without the loader imports a .svelte file as its path.
	const path = "/app/App.svelte" as never;
	await expect(render(path, { renderer })).rejects.toMatchObject({ code: "not_a_component" });
});
