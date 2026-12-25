import { createTestRenderer } from "@opentui/core/testing";
import { render } from "@sohedra/svelte-opentui";

import Unsafe from "./Unsafe.svelte";

const setup = await createTestRenderer({ width: 10, height: 2 });
try {
	await render(Unsafe, { renderer: setup.renderer });
} catch (error) {
	process.stdout.write(`${(error as Error).message.split("\n")[0]}\n`);
}
await setup.dispose();
