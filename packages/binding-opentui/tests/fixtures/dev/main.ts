// Mounts a component that writes state in a `$derived`, and prints the error Svelte throws: the
// development build's sentence, or the production build's bare link.

import { createTestRenderer } from "@opentui/core/testing";
import renderer, { openTUIRenderer } from "@sohedra/svelte-opentui/internal/renderer";
import { flushSync, mount } from "svelte";

import Unsafe from "./Unsafe.svelte";

const setup = await createTestRenderer({ width: 10, height: 2 });
try {
	mount(Unsafe, { target: openTUIRenderer.rootOf(setup.renderer.root), renderer });
	flushSync();
} catch (error) {
	process.stdout.write(`${(error as Error).message.split("\n")[0]}\n`);
}
await setup.dispose();
