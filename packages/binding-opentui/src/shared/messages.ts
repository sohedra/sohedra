// The binding's messages, one entry for each: the plain sentence and the fix. The compile step
// reports them with the place in the component, the renderer as they happen. Each error carries
// its entry's name as `code`.

/** The details each message is written from. */
export interface MessageDetails {
	unknown_element: { tag: string };
	/** `parent` is the tag of the `<text>` or inline element. */
	block_in_text: { tag: string; parent: string };
	/** `what` is the text, quoted, or the inline element's tag in brackets. */
	text_where_none: { what: string; parent: string };
	/** `name` is the attribute as written (`onMouseDown`); `events` lists the element's. */
	unknown_event: { name: string; tag: string; events: string };
	constructor_only_option: { name: string; tag: string };
	/** `what` is what the component wrote: `<style>`, `class`, `style:color`… */
	no_css: { what: string };
	no_renderer: Record<string, never>;
}

/** A message's code. */
export type MessageCode = keyof MessageDetails;

interface Entry<Details> {
	message(details: Details): string;
	fix(details: Details): string;
}

const MESSAGES: { readonly [Code in MessageCode]: Entry<MessageDetails[Code]> } = {
	unknown_element: {
		message: ({ tag }) => `<${tag}> is not an OpenTUI element.`,
		fix: () =>
			"Use one of box, text, scrollbox, input, textarea, select, tab-select, ascii-font, code, markdown, diff, line-number, or the inline span, b, i, u, a and br.",
	},
	block_in_text: {
		message: ({ tag, parent }) =>
			`<${tag}> is inside <${parent}>, which holds only text and inline elements.`,
		fix: () => "Move it out of the text, or use span, b, i, u, a or br.",
	},
	text_where_none: {
		message: ({ what, parent }) => `<${parent}> takes no text, so ${what} inside it does not show.`,
		fix: ({ parent }) => `Put the text beside the <${parent}>, or give it to one of its options.`,
	},
	unknown_event: {
		message: ({ name, tag }) => `${name} is not an event of <${tag}>.`,
		fix: ({ events }) =>
			events === ""
				? "Put the listener on the <text> or another block element around it."
				: `Use one of its events, spelled as written here (the case counts): ${events}.`,
	},
	constructor_only_option: {
		message: ({ name, tag }) =>
			`${name} of <${tag}> changed after the element was made, and OpenTUI reads it only then.`,
		fix: () => "Wrap the element in {#key} on the value, so it is made again when it changes.",
	},
	no_css: {
		message: ({ what }) => `${what} has no effect: OpenTUI has no CSS.`,
		fix: () =>
			'Style an element with its own props, as in <box flexDirection="row" padding={1}> or <text fg="cyan">.',
	},
	no_renderer: {
		message: () => "There is no renderer here: no app that render() started is running this code.",
		fix: () =>
			"Call useRenderer() and onKey() while a component of the app starts, at the top of its <script>, not in a handler or a timer.",
	},
};

/** The text of one message: the sentence, where it is when known, then the fix. */
export function messageOf<Code extends MessageCode>(
	code: Code,
	details: MessageDetails[Code],
	where?: string,
): string {
	const entry = MESSAGES[code];
	const place = where === undefined ? "" : `\n  at ${where}`;
	return `${entry.message(details)}${place}\n${entry.fix(details)}`;
}

/** The error for one message; `code` is its entry's name. */
export function sohedraError<Code extends MessageCode>(
	code: Code,
	details: MessageDetails[Code],
	where?: string,
): Error & { code: Code } {
	return Object.assign(new Error(messageOf(code, details, where)), { code });
}
