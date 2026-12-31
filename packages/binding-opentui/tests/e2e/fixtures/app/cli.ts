import { render } from "@sohedra/svelte-opentui";

import App from "./App.svelte";
import Throws from "./Throws.svelte";

if (process.argv.includes("--throw")) {
	await render(Throws, { renderer: { exitOnCtrlC: false } }).catch(() => {});
} else {
	const app = await render(App, { renderer: { exitOnCtrlC: false } });
	await new Promise((resolve) => setTimeout(resolve, 50));
	if (process.argv.includes("--destroy")) {
		app.renderer.destroy();
	} else {
		await app.unmount();
	}
}
