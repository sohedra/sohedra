// Sets up each browser test file and test: state the browser holds across tests and files (the
// tester frame Playwright acts on, the real pointer's position, the frame's focus) does not leak
// into a test.
import { beforeAll, beforeEach } from "vitest";
import { commands } from "vitest/browser";

declare module "vitest/browser" {
	interface BrowserCommands {
		awaitTesterFrame: () => Promise<void>;
		parkPointer: () => Promise<void>;
	}
}

beforeAll(async () => {
	await commands.awaitTesterFrame();
});

beforeEach(async () => {
	await commands.parkPointer();
	// The tester frame holds the page's focus, as a page a user types into does: Playwright's Tab
	// goes to the top page otherwise, and Firefox's first Tab there focuses the frame itself.
	window.focus();
	// A test that dispatched the window's blur leaves the focus record thinking the window lost
	// focus: the focus the window holds is reported again.
	window.dispatchEvent(new FocusEvent("focus"));
});
