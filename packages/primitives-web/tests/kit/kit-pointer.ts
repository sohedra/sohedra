// A held mouse press, as a user holds it: the button goes down where the pointer is, the pointer
// may move, and the button comes up wherever it is then. Playwright's mouse holds it between steps.
import { onTestFinished } from "vitest";
import { commands } from "vitest/browser";

declare module "vitest/browser" {
	interface BrowserCommands {
		pressPointer: () => Promise<void>;
		releasePointer: () => Promise<void>;
	}
}

/** A held mouse button: `release()` lets it go where the pointer is. */
export interface HeldPointer {
	release(): Promise<void>;
}

/** Presses the main mouse button where the pointer is; the test's end releases it if needed. */
export async function holdPointer(): Promise<HeldPointer> {
	let held = true;
	const release = async () => {
		if (held) {
			held = false;
			await commands.releasePointer();
		}
	};
	onTestFinished(release);
	await commands.pressPointer();
	return { release };
}
