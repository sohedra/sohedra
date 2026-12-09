// Server HTML read as text, in the ssr project: no page and no browser.

/**
 * The HTML without Svelte's hydration markers (`<!--[-->`, `<!--]-->`, `<!---->`). Comments are
 * removed until none is left, so removing one can't join the text around it into another.
 */
export function withoutHydrationMarkers(html: string): string {
	let previous: string;
	let current = html;
	do {
		previous = current;
		current = current.replace(/<!--[\s\S]*?--!?>/g, "");
	} while (current !== previous);
	return current;
}
