// The app a loader runs: it mounts on OpenTUI's test renderer, prints the frame, updates, and
// prints it again. `tests/loaders/` runs it on Node and on Bun.

import { createTestRenderer } from "@opentui/core/testing";
import renderer, { openTUIRenderer } from "@sohedra/binding-opentui/internal/renderer";
import { flushSync, mount, unmount } from "svelte";

import App from "./App.svelte";

const setup = await createTestRenderer({ width: 24, height: 9 });
const app = mount(App, { target: openTUIRenderer.rootOf(setup.renderer.root), renderer });

async function frame(): Promise<string> {
	flushSync();
	await setup.renderOnce();
	return setup
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd())
		.join("\n")
		.trimEnd();
}

const first = await frame();
app.more();
const second = await frame();
await unmount(app);
await setup.dispose();
process.stdout.write(`${first}\n---\n${second}\n`);
