import { createTestRenderer } from "@opentui/core/testing";
import { render } from "@sohedra/svelte-opentui";
import { flushSync } from "svelte";

import App from "./App.svelte";

const setup = await createTestRenderer({ width: 24, height: 9 });
const app = await render(App, { renderer: setup.renderer });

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
app.exports.more();
const second = await frame();
await app.unmount();
await setup.dispose();
process.stdout.write(`${first}\n---\n${second}\n`);
