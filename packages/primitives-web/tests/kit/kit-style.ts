// Page styles a test needs: a stylesheet put in the document head and removed when the test ends,
// a closing fade with animations on, and the style that lifts a dialog's popup above its backdrop.
import { onTestFinished } from "vitest";

/** Adds a `<style>` holding `css` to the document head until the test ends. */
export function injectStyle(css: string): HTMLStyleElement {
	const style = document.head.appendChild(document.createElement("style"));
	style.textContent = css;
	onTestFinished(() => style.remove());
	return style;
}

/**
 * A page's own style that puts a dialog's popup above its modal backdrop, which covers the page at
 * `position: fixed`: without it a real press inside an unstyled popup lands on the backdrop.
 */
export function liftPopups(): HTMLStyleElement {
	return injectStyle('[role="dialog"], [role="alertdialog"] { position: relative; }');
}

/**
 * Fades `selector` out over `duration` while it closes (`[data-ending-style]`), with animations on
 * until the test ends.
 */
export function animateClosing(selector: string, duration: string): void {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	injectStyle(`
		@keyframes kit-closing-fade {
			to {
				opacity: 0;
			}
		}
		${selector}[data-ending-style] {
			animation: kit-closing-fade ${duration} linear;
		}
	`);
	onTestFinished(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});
}
