// A held key, as a user holds it: one keydown, then the OS's auto-repeats (`repeat` true), then the
// keyup; Playwright's keyboard holds it between steps. And focus as a keyboard moves it: Tab away,
// a visible focus, and Tab to a control WebKit's Tab skips (by script, or after the key).
import { flushSync } from "svelte";
import { onTestFinished } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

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

/**
 * Presses Tab with a button placed after everything on the page, so focus leaves the focused
 * element in every engine: Firefox keeps focus on the page's last focusable element when Tab finds
 * nothing after it, and the element never blurs.
 */
export async function tabAway(): Promise<void> {
	const after = document.createElement("button");
	after.type = "button";
	after.textContent = "After";
	document.body.append(after);
	onTestFinished(() => after.remove());
	await userEvent.tab();
}

/**
 * Focuses `element` as a keyboard user's focus: `:focus-visible` matches in every engine. Firefox
 * decides a script's focus from how focus moved before, not from the last input, so after a mouse
 * focus it doesn't match even right after a key press.
 */
export function focusVisibly(element: Element): void {
	(element as HTMLElement).focus({ focusVisible: true });
}

/**
 * Moves focus to `element` as Tab does, or off the focused element with `null`, for a control
 * WebKit's Tab skips (range inputs, buttons, links): a visible script focus stands for the key in
 * every engine.
 */
export function tabTo(element: Element | null): void {
	if (element) {
		focusVisibly(element);
	} else {
		(document.activeElement as HTMLElement | null)?.blur();
	}
	flushSync();
}

/**
 * Presses Tab (Shift+Tab with `backward`) toward `next`, a control WebKit's Tab skips. WebKit's key
 * would take focus out of the page instead, so there a dispatched Tab keydown at the focused element
 * and a visible script focus on `next` stand for it. Other engines get the real key.
 */
export async function tabOnto(next: Element, { backward = false } = {}): Promise<void> {
	if (server.browser !== "webkit") {
		await userEvent.keyboard(backward ? "{Shift>}{Tab}{/Shift}" : "{Tab}");
		return;
	}
	const init = { key: "Tab", shiftKey: backward, bubbles: true, cancelable: true };
	const pressed = document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", init));
	if (pressed !== false) {
		tabTo(next);
	}
}
