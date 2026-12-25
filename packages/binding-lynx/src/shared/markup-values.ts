/** Starts a value that isn't plain text, and the name of every attribute the build wrote. */
export const TAG = "\uE000";
const CAPITAL = "\uE001";

/**
 * An attribute value as the server copy writes it, keeping its type for the markup reader: a string
 * as it is (one that starts with the tag gets a second), anything else behind the tag as JSON.
 * `null` and `undefined` stay, for Svelte to leave the attribute out, as does a value JSON can't
 * write, which the background leaves out too.
 */
export function typed(value: unknown): string | null | undefined {
	if (typeof value === "string") return value.startsWith(TAG) ? TAG + value : value;
	if (value === null || value === undefined) return value;
	let json: string | undefined;
	try {
		// Boundary: `JSON.stringify` gives `undefined` for a function or a symbol, as its types omit.
		json = JSON.stringify(value) as string | undefined;
	} catch {
		return undefined;
	}
	return json === undefined ? undefined : TAG + json;
}

/** The value `typed` wrote, when it isn't an object. */
export function untyped(text: string): string | number | boolean | null {
	if (!text.startsWith(TAG)) return text;
	if (text.startsWith(TAG, 1)) return text.slice(1);
	// Boundary: `typed` writes any other value that isn't an object as a number or a boolean.
	return JSON.parse(text.slice(1)) as number | boolean | null;
}

/** The JSON of an object `typed` wrote, or `null` for any other text. */
export function typedObjectJson(text: string): string | null {
	if (!text.startsWith(TAG) || text.startsWith(TAG, 1)) return null;
	const first = text[1];
	return first === "{" || first === "[" ? text.slice(1) : null;
}

/**
 * An attribute's name as the server copy writes it: tagged, so that Svelte's server applies none of
 * HTML's rules to it, and without capitals, which the server lowers on most elements.
 */
export function markedName(name: string): string {
	return TAG + name.replace(/[A-Z]/g, (letter) => CAPITAL + letter.toLowerCase());
}

/** The name `markedName` wrote, or `null` for a name the build left as it was. */
export function unmarkedName(name: string): string | null {
	if (!name.startsWith(TAG)) return null;
	return name.slice(1).replace(/\uE001(.)/g, (_, letter: string) => letter.toUpperCase());
}

/** A handler as the server copy writes it, a bare tag: the client listens for any value but null. */
export function handlerFlag(handler: unknown): string | null {
	return handler === null || handler === undefined ? null : TAG;
}

/** A spread's attributes as the server copy writes them. `class` and `style` stay for Svelte. */
export function typedAttributes(attributes: object | null | undefined): Record<string, unknown> {
	const written: Record<string, unknown> = {};
	if (attributes === null || attributes === undefined) return written;
	for (const [name, value] of Object.entries(attributes)) {
		if (name === "class" || name === "style") {
			written[name] = value;
		} else if (name.startsWith("on")) {
			written[markedName(name)] = handlerFlag(value);
		}
		// The client leaves out a spread's `On…` names.
		else if (!/^on./i.test(name)) {
			written[markedName(name)] = typed(value);
		}
	}
	return written;
}

/**
 * `<frame>` as the server copy writes it: Svelte's server takes the tag for HTML's, and refuses it.
 *
 * @workaround frame-tag kind=svelte-gap delete-when="Svelte's server lets a `<frame>` in other elements"
 */
export const FRAME_ON_SERVER = "lynx-frame";
