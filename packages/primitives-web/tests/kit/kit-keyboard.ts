// A held key, as a user holds it: one keydown, then the OS's auto-repeats (`repeat` true) at
// whatever has focus by then, then the keyup. Playwright's keyboard holds the key between steps.
import { onTestFinished } from "vitest";
import { commands } from "vitest/browser";

declare module "vitest/browser" {
	interface BrowserCommands {
		pressKey: (key: string) => Promise<void>;
		releaseKey: (key: string) => Promise<void>;
	}
}

/** A key held down: `repeat()` sends its auto-repeats, `release()` lets it go. */
export interface HeldKey {
	repeat(times?: number): Promise<void>;
	release(): Promise<void>;
}

/** Presses `key` (`"Enter"`, `" "`) and holds it; the test's end releases it if the test didn't. */
export async function holdKey(key: string): Promise<HeldKey> {
	const name = key === " " ? "Space" : key;
	let held = true;
	const release = async () => {
		if (held) {
			held = false;
			await commands.releaseKey(name);
		}
	};
	onTestFinished(release);
	await commands.pressKey(name);
	return {
		async repeat(times = 3) {
			for (let i = 0; i < times; i += 1) {
				await commands.pressKey(name);
			}
		},
		release,
	};
}
