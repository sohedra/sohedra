import { elementInfo, ELEMENTS } from "./elements.ts";

export interface MessageDetails {
	unknown_element: { tag: string };
	unknown_custom_element: { tag: string };
	custom_tag_name: { tag: string };
	/** `parent` is the tag of the `<text>` or inline element. */
	block_in_text: { tag: string; parent: string };
	/** `what` is the text, quoted, or an element's tag in brackets. */
	nothing_inside: { what: string; parent: string };
	no_lines: { tag: string; parent: string };
	/** `name` is the attribute as written (`onMouseDown`); `events` lists the element's. */
	unknown_event: { name: string; tag: string; events: string };
	not_an_event_target: Record<string, never>;
	constructor_only_option: { name: string; tag: string };
	own_option: { name: string; tag: string };
	option_case: { name: string; known: string; tag: string };
	option_not_taken: { name: string; tag: string };
	unknown_option: { name: string; tag: string };
	/** `what` is what the component wrote: `<style>`, `class`, `style:color`… */
	no_css: { what: string };
	white_space: Record<string, never>;
	no_renderer: Record<string, never>;
	not_a_renderer: Record<string, never>;
	mount_target: Record<string, never>;
	mount_off_screen: Record<string, never>;
	mount_before_app: Record<string, never>;
	not_mounted: Record<string, never>;
	portal_target: Record<string, never>;
	scrollback_size: { axis: "width" | "height"; value: number };
	scrollback_renderer: { name: string };
	tick_rate: { fps: number };
	/** `got` is what `typeof` says of it. */
	slot_content: { got: string };
	no_keymap: Record<string, never>;
	keymap_target: { targetMode: string };
	/** `value` and `only` are written as JSON. */
	compiler_option: { name: string; value: string; only: string };
	/** `name` is the attribute of `<svelte:options>`. */
	dom_component: { name: string };
	preserve_whitespace: Record<string, never>;
	legacy_component: Record<string, never>;
	restart_needed: { file: string };
	exports_not_swapped: { file: string };
	/** `missing` is what the binding looks for in the compiled code. */
	hot_reload_code: { missing: string };
	svelte_config: { file: string };
	/** `file` is how to import what the field names. */
	svelte_field: { name: string; file: string };
	two_versions: { name: string; used: string; unused: string };
	preprocess: { file: string };
	/** `command` is how to start an app on `runtime`. */
	wrong_loader: { loader: string; runtime: string; command: string };
	build_for_browser: Record<string, never>;
	svelte_server_build: Record<string, never>;
	/** `got` is what `typeof` says of it. */
	not_a_component: { got: string };
}

export type MessageCode = keyof MessageDetails;

interface Entry<Details> {
	message(details: Details): string;
	fix(details: Details): string;
}

const takesLines = (tag: string): boolean => elementInfo(tag)?.content === "lines";

const MESSAGES: { readonly [Code in MessageCode]: Entry<MessageDetails[Code]> } = {
	unknown_element: {
		message: ({ tag }) => `<${tag}> is not an OpenTUI element.`,
		fix: () =>
			`Use one of ${Object.keys(ELEMENTS).join(", ")}, or add your own with extend(), under a tag with a hyphen.`,
	},
	unknown_custom_element: {
		message: ({ tag }) => `<${tag}> is not an OpenTUI element, and no extend() added it.`,
		fix: ({ tag }) =>
			`Call extend({ "${tag}": … }) from @sohedra/svelte-opentui before the app starts, or check the spelling.`,
	},
	custom_tag_name: {
		message: ({ tag }) => `extend() can't add <${tag}>.`,
		fix: () => "Use a tag with a hyphen that no element of OpenTUI has, such as qr-code.",
	},
	block_in_text: {
		message: ({ tag, parent }) =>
			`<${tag}> is inside <${parent}>, which holds only text and inline elements.`,
		fix: () => "Move it out of the text, or use span, b, i, u, a or br.",
	},
	nothing_inside: {
		message: ({ what, parent }) =>
			takesLines(parent)
				? `<${parent}> shows an element with lines of text, so ${what} does not show.`
				: `<${parent}> takes nothing between its tags, so ${what} does not show.`,
		fix: ({ parent }) =>
			takesLines(parent)
				? "Put it in a <code>, a <text> or a <textarea> directly inside it."
				: `Put it beside the <${parent}>, or give it to one of its options.`,
	},
	no_lines: {
		message: ({ tag, parent }) =>
			`<${parent}> shows an element with lines of text, so <${tag}> does not show.`,
		fix: () => "Put a <code>, a <text> or a <textarea> directly inside it.",
	},
	unknown_event: {
		message: ({ name, tag }) => `${name} is not an event of <${tag}>.`,
		fix: ({ events }) =>
			events === ""
				? "Put the listener on the <text> or another block element around it."
				: `Use one of its events, spelled as written here (the case counts): ${events}.`,
	},
	not_an_event_target: {
		message: () => "on() was given something that has no events.",
		fix: () => "Give it an element, an EventTarget or an EventEmitter, such as the renderer.",
	},
	constructor_only_option: {
		message: ({ name, tag }) =>
			`${name} of <${tag}> changed after the element was made, and OpenTUI reads it only then.`,
		fix: () => "Wrap the element in {#key} on the value, so it is made again when it changes.",
	},
	own_option: {
		message: ({ name, tag }) => `${name} of <${tag}> has no effect: the element sets it itself.`,
		fix: () => "Leave it out, or put the element in a <box> that has it.",
	},
	option_case: {
		message: ({ name, tag }) => `<${tag}> has no option ${name}, so it has no effect.`,
		fix: ({ known }) => `Write ${known}: upper and lower case count.`,
	},
	unknown_option: {
		message: ({ name, tag }) => `<${tag}> has no option ${name}, so it has no effect.`,
		fix: ({ tag }) =>
			`Use an option of OpenTUI's <${tag}>. For the color of a text it is fg, for that of a box backgroundColor.`,
	},
	option_not_taken: {
		message: ({ name, tag }) =>
			`${name} of <${tag}> changed, but the class of the element has no property ${name} to take it.`,
		fix: ({ name }) =>
			`Give the class a setter for it, or name it in extend's \`fixed\`, as in { class, fixed: ["${name}"] }, and wrap the element in {#key} on the value.`,
	},
	no_css: {
		message: ({ what }) => `${what} has no effect: OpenTUI has no CSS.`,
		fix: () =>
			'Style an element with its own props, as in <box flexDirection="row" padding={1}> or <text fg="cyan">.',
	},
	white_space: {
		message: () => 'whiteSpace takes only "pre", written as text.',
		fix: () => 'Write whiteSpace="pre" to keep line breaks and spaces, or leave it out.',
	},
	no_renderer: {
		message: () => "There is no renderer here: this component was mounted without render().",
		fix: () =>
			"Start the app with render() from @sohedra/svelte-opentui: it gives every component of the app its renderer.",
	},
	not_a_renderer: {
		message: () => "render() was given a renderer that is not a CliRenderer of this @opentui/core.",
		fix: () =>
			"Pass what createCliRenderer() returned, or a plain config object. If you did, the app has two copies of @opentui/core: keep one.",
	},
	mount_target: {
		message: () => "mount() was given a target that is neither an element nor a renderable.",
		fix: () => "Pass an element from bind:this or an OpenTUI renderable, such as renderer.root.",
	},
	mount_before_app: {
		message: () => "mount() was given an object of a renderer that no app was started on.",
		fix: () => "Start the app with render(App, { renderer }). mount() adds to an app that runs.",
	},
	not_mounted: {
		message: () => "unmount() was given what mount() did not return, so nothing ended.",
		fix: () => "Pass what mount() returned. An app that render() started ends with app.unmount().",
	},
	mount_off_screen: {
		message: () =>
			"mount() was given a target that is not on a screen: it is not shown yet, or it is gone.",
		fix: () =>
			"Mount the layer while the target is shown, or pass context: what getAllContexts() returned while a component of the app started.",
	},
	portal_target: {
		message: () => "<Portal> was given a target that is neither an element nor a renderable.",
		fix: () => "Pass an element from bind:this or an OpenTUI renderable, or leave target out.",
	},
	scrollback_size: {
		message: ({ axis, value }) => `The ${axis} of a scrollback write is ${value}.`,
		fix: () => "Pass a finite number of cells, or leave it out.",
	},
	scrollback_renderer: {
		message: ({ name }) =>
			`${name}() of the renderer needs a terminal, and the scrollback has none.`,
		fix: () =>
			"A component that writeToScrollback() draws is drawn once. Call it in the app, on the app's renderer.",
	},
	tick_rate: {
		message: ({ fps }) => `onAnimationTick() can't tick ${fps} times a second.`,
		fix: () => "Return a finite number above 0, or undefined or 0 for no ticks.",
	},
	slot_content: {
		message: ({ got }) => `A plugin's function for a slot returned a value of type ${got}.`,
		fix: () => "Return a component, a snippet, or nothing.",
	},
	no_keymap: {
		message: () => "There is no keymap here: no component around this one called setKeymap().",
		fix: () =>
			"Make the keymap beside the renderer, createDefaultOpenTuiKeymap(renderer), give it to the app as a prop, and call setKeymap(() => keymap) while a component above this one starts.",
	},
	keymap_target: {
		message: ({ targetMode }) =>
			`useBindings() was given targetMode "${targetMode}" and no target to go with it.`,
		fix: () =>
			"Add the element as target, from bind:this, or leave targetMode out for keys that always work.",
	},
	compiler_option: {
		message: ({ name, value }) =>
			`compilerOptions.${name} is ${value}, which a component in the terminal can't be compiled with.`,
		fix: ({ only }) => `Leave it out of your Svelte config: here it is always ${only}.`,
	},
	dom_component: {
		message: ({ name }) => `<svelte:options ${name}> makes a component for a browser's page.`,
		fix: () => "Leave it out: every component of the app draws with OpenTUI.",
	},
	preserve_whitespace: {
		message: () =>
			"preserveWhitespace would show the line breaks and the indentation of the source.",
		fix: () =>
			'Leave it out, and write whiteSpace="pre" on an element whose text is to stay as written.',
	},
	legacy_component: {
		message: () =>
			"<svelte:options runes={false}> asks for Svelte 4's syntax, which only a package's component can have.",
		fix: () => "Leave it out, and write the component with $props, $state and $derived.",
	},
	restart_needed: {
		message: ({ file }) => `${file} changed, but the running app still has the version before.`,
		fix: () => "Start the app again to see the change: only components are swapped while it runs.",
	},
	exports_not_swapped: {
		message: ({ file }) =>
			`${file} changed what its <script module> exports, but the files that import it still have the version before.`,
		fix: () =>
			"Start the app again to see the change there: only the component itself was swapped.",
	},
	hot_reload_code: {
		message: ({ missing }) =>
			`Hot reload does not work with this version of Svelte: its code for a component has no "${missing}".`,
		fix: () =>
			"Install the version of Svelte that @sohedra/svelte-opentui asks for, or turn hot reload off: leave out --hot and compilerOptions.hmr.",
	},
	svelte_config: {
		message: ({ file }) => `${file} has no default export.`,
		fix: () => "Export the config: export default { compilerOptions: { … } }.",
	},
	svelte_field: {
		message: ({ name }) =>
			`${name} names its Svelte files only in the "svelte" field of its package.json, which is not read here.`,
		fix: ({ file }) =>
			`Import ${file} instead, or ask its author for "exports" with the condition "svelte".`,
	},
	two_versions: {
		message: ({ name, used, unused }) =>
			`The app has two versions of ${name}, and on Bun every import gets the one in ${used}, not ${unused}.`,
		fix: ({ name }) =>
			`Install one version of ${name} for all, with "overrides" in the app's package.json.`,
	},
	preprocess: {
		message: ({ file }) => `The preprocessors in ${file} do not run on components in the terminal.`,
		fix: () => 'Svelte reads TypeScript without one: write <script lang="ts">.',
	},
	wrong_loader: {
		message: ({ loader, runtime }) => `${loader} does not run on ${runtime}.`,
		fix: ({ command }) => `Start the app with: ${command}`,
	},
	build_for_browser: {
		message: () => "vite build makes a bundle for the browser here, where OpenTUI does not run.",
		fix: () => 'Set your entry file in the Vite config: build: { ssr: "src/main.ts" }.',
	},
	svelte_server_build: {
		message: () => "Svelte was loaded as its server build, which can't draw in the terminal.",
		fix: () =>
			"Start the app with --import @sohedra/svelte-opentui/node or --preload @sohedra/svelte-opentui/bun, or bundle it with the plugin from /vite or /bun. A setup of your own needs the condition svelte-custom-renderer.",
	},
	not_a_component: {
		message: ({ got }) => `What was given to be shown is no component: its type is ${got}.`,
		fix: () =>
			"If it comes from a .svelte file, nothing compiled that file. Start the app with --import @sohedra/svelte-opentui/node or --preload @sohedra/svelte-opentui/bun, or bundle it with the plugin from /vite or /bun.",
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

const warned = new Set<string>();

/** In development, reports a mistake the app goes on with, once for the same details. */
export function warnOnce<Code extends MessageCode>(
	code: Code,
	details: MessageDetails[Code],
): void {
	if (process.env["NODE_ENV"] === "production") return;
	const message = messageOf(code, details);
	if (warned.has(message)) return;
	warned.add(message);
	// OpenTUI shows the console in its own overlay, where a terminal app's warnings are read.
	console.warn(message);
}
