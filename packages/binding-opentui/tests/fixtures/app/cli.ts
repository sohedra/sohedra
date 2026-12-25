// The app on a real terminal renderer that `render` makes: it starts, draws, and ends by unmounting
// or, with `--destroy`, by its renderer being destroyed, as Ctrl+C does; with `--throw`, a component
// that throws while it starts. Each way the process then exits by itself. On CI there is no
// terminal, and OpenTUI draws to the output it has.

import { render } from "@sohedra/svelte-opentui";

import App from "./App.svelte";
import Throws from "./Throws.svelte";

if (process.argv.includes("--throw")) {
	await render(Throws, { renderer: { exitOnCtrlC: false } }).catch(() => {});
} else {
	const app = await render(App, { renderer: { exitOnCtrlC: false } });
	await new Promise((resolve) => setTimeout(resolve, 50));
	if (process.argv.includes("--destroy")) app.renderer.destroy();
	else await app.unmount();
}
