// Page styles a test needs: a stylesheet put in the document head and removed when the test ends,
// and the style that lifts a dialog's popup above its modal backdrop.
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
