import {
	CodeRenderable,
	getTreeSitterClient,
	ImageRenderable,
	RGBA,
	setRenderableProp,
} from "@opentui/core";
import type * as OpenTUI from "@opentui/core";
import type { Renderable } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ElementNode } from "../../../src/elements/element-node.ts";
import { rootOf } from "../../../src/elements/element-tree.ts";
import { kindOf } from "../../../src/elements/kinds.ts";
import renderer from "../../../src/elements/renderer.ts";
import { LAYOUT, sweptElements } from "../../helpers/option-values.ts";

// The binding writes each option through this function.
vi.mock("@opentui/core", async (importOriginal) => {
	const core = await importOriginal<typeof OpenTUI>();
	return { ...core, setRenderableProp: vi.fn(core.setRenderableProp) };
});

type Options = Record<string, unknown>;

// One for all, since a syntax style belongs to the renderer it was made for.
const setup = await createTestRenderer({ width: 40, height: 14 });
const root = rootOf(setup.renderer.root);
const after = createElement("text", { content: "after" });
renderer.insert(root, after, null);
const errors: string[] = [];
setup.renderer.on("render:error", ({ error }) => errors.push(String(error)));

// An option that an element sets itself is a warning.
beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => void vi.restoreAllMocks());
afterAll(() => setup.dispose());

const SWEEPS = sweptElements(setup.renderer);

/** Why some options of some elements are not as the tests below ask. An entry that is wrong fails. */
type Exceptions = Partial<Record<string, Record<string, string>>>;

const WITHOUT_EFFECT: Exceptions = {
	scrollbox: {
		gap: "OpenTUI leaves the content as it is: contentOptions has a gap",
		rowGap: "as gap",
		columnGap: "as gap",
	},
	"embedded-terminal": { maxScrollback: "only OpenTUI's native part has it" },
};

const DIFFERENT_LATER: Exceptions = {
	input: { maxLength: "cutting the text moves the cursor to its start" },
	textarea: { initialValue: "it is the first text only, as its name says" },
	code: { initialStyledText: "it shows only until the content does" },
	scrollbar: { width: "OpenTUI sizes the track only once: trackOptions has a width" },
};

const NOT_TAKEN_BACK: Exceptions = {
	input: { maxLength: "the text it cut off is gone" },
	textarea: { initialValue: "the text is the user's by then" },
	"textarea with tabs shown": { tabIndicatorColor: "OpenTUI's setter ignores undefined" },
	"code with tabs shown": { tabIndicatorColor: "OpenTUI's setter ignores undefined" },
	"ascii-font": { text: "with no text from the start it is a cell wide, and later none" },
	scrollbar: { width: "as when it is set later" },
	"slider with a thumb of its own": { min: "the value stays, as the user may have moved it" },
};

const NOT_FIXED: Exceptions = {
	"frame-buffer": { respectAlpha: "a field that is read once, for the native buffer" },
	"time-to-first-draw": {
		label: "a private field, which draws nothing when it changes",
		precision: "as label",
	},
};

const NOT_WRITTEN_ONCE: Exceptions = {
	"line-number": {
		showLineNumbers: "the constructor ignores it: it is of the child, so it is written with each",
	},
	"tab-select": {
		selectedIndex: "OpenTUI has no property for it, so the binding writes it itself",
	},
};

/** Fields that differ between equal objects: ids OpenTUI gives out, counters, clocks and caches. */
const NOT_STATE = new RegExp(
	[
		"^_?parent$",
		"^_?ctx$",
		"^_?num$",
		"^_shown$",
		"^_text$",
		"^_opens$",
		"^chunks$",
		"^leftSide",
		"^rightSide",
		"cached",
		"checkPainted",
		"codeRenderable",
		"codeWidths",
		"committedValue",
		"dirty",
		"drawnFrame",
		"generation",
		"handle",
		"hooksRegistered",
		"initialValueSet",
		"lineInfo",
		"listener",
		"manualStyled",
		"observedLayout",
		"promise",
		"ptr",
		"revision",
		"runtime",
		"shouldRender",
		"version",
	].join("|"),
	"i",
);

const TAGS = [...new Set(SWEEPS.map(({ tag }) => tag))];

/** The options all elements share are shown to work on a box. */
const SHARED = new Set(Object.keys(LAYOUT));

it.each(TAGS)(
	"each value here shows on a <%s>, but for the options it sets itself",
	async (tag) => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const without = new Set<string>();
		const shown = new Set<string>();
		for (const swept of SWEEPS.filter((swept) => swept.tag === tag)) {
			const { base, values, required = [] } = swept;
			for (const [name, value] of Object.entries(values)) {
				if (tag !== "box" && SHARED.has(name)) continue;
				const given = await show(tag, { ...base, [name]: value });
				const bare = await show(tag, required.includes(name) ? base : omit(base, name));
				const list = differences(given, bare).length > 0 ? shown : without;
				list.add(name);
			}
		}
		const never = [...without].filter((name) => !shown.has(name));
		expect(never).toEqual(Object.keys(WITHOUT_EFFECT[tag] ?? {}));
		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
	},
);

describe.each(SWEEPS)("<$tag> $when", (swept) => {
	const { tag, when, base, values, required = [] } = swept;
	const label = when === undefined ? tag : `${tag} ${when}`;
	const kind = kindOf(tag)!;
	const names = Object.keys(values).filter((name) => !kind.fixed.has(name));

	it("is the same with an option from the start and with one set later", async () => {
		const wrong: Record<string, string[]> = {};
		for (const name of names) {
			const given = await show(tag, { ...base, [name]: values[name] });
			const later = await show(tag, base, (element) => {
				renderer.setAttribute(element, name, values[name]);
			});
			note(wrong, name, differences(later, given));
		}
		allow(wrong, DIFFERENT_LATER[label]);
		expect(wrong).toEqual({});
	});

	it("is the same without an option as with one taken back", async () => {
		const wrong: Record<string, string[]> = {};
		for (const name of names) {
			if (required.includes(name)) continue;
			const bare = await show(tag, omit(base, name));
			const back = await show(tag, { ...base, [name]: values[name] }, (element) => {
				renderer.removeAttribute(element, name);
			});
			note(wrong, name, differences(back, bare));
		}
		const ids: Record<string, string> = names.includes("id")
			? { id: "OpenTUI makes one up only for a new object" }
			: {};
		allow(wrong, { ...ids, ...NOT_TAKEN_BACK[label] });
		expect(wrong).toEqual({});
	});

	it("can't be given later an option that is known as the constructor's only", async () => {
		const settable: string[] = [];
		for (const name of Object.keys(values).filter((name) => kind.fixed.has(name))) {
			const given = await show(tag, { ...base, [name]: values[name] });
			const later = await show(tag, base, (element) => {
				try {
					setRenderableProp(element.renderable!, name, values[name], base[name]);
				} catch {
					// An option with only a getter.
				}
			});
			if (differences(later, given).length === 0) {
				settable.push(name);
			}
		}
		expect(settable).toEqual(Object.keys(NOT_FIXED[label] ?? {}));
	});

	it("sets itself, whatever it is given, each option that is known as its own", async () => {
		for (const name of Object.keys(values).filter((name) => kind.own.has(name))) {
			const options = { ...base, [name]: values[name] };
			const given = await showObject(kind.make(setup.renderer, options) as Renderable);
			const bare = await showObject(kind.make(setup.renderer, base) as Renderable);
			expect(differences(given, bare)).toEqual([]);
		}
	});

	it("gives its object each option once", async () => {
		const make = vi.spyOn(kind, "make");
		const write = vi.mocked(setRenderableProp);
		const written: Record<string, number> = {};
		for (const name of Object.keys(values).filter((name) => !kind.own.has(name))) {
			make.mockClear();
			write.mockClear();
			await show(tag, { ...base, [name]: values[name] });
			// The first object is the element's: those inside it follow.
			const [, options] = make.mock.calls[0]!;
			const writes = write.mock.calls.filter(([, other]) => other === name).length;
			written[name] = writes + (name in options ? 1 : 0);
		}
		const others = Object.keys(written).filter((name) => written[name] !== 1);
		expect(others).toEqual(Object.keys(NOT_WRITTEN_ONCE[label] ?? {}));
	});
});

/** Takes the exceptions out of `wrong`, once it is clear that each is still one. */
function allow(wrong: Record<string, string[]>, exceptions: Record<string, string> = {}): void {
	for (const name of Object.keys(exceptions)) {
		expect(wrong, `${name} is right now: take it off the list`).toHaveProperty(name);
		delete wrong[name];
	}
}

function omit(options: Options, name: string): Options {
	return Object.fromEntries(Object.entries(options).filter(([key]) => key !== name));
}

function note(wrong: Record<string, string[]>, name: string, found: string[]): void {
	if (found.length > 0) {
		wrong[name] = found;
	}
}

/** The frame, the errors of drawing it, and the fields of the object and of those inside it. */
type State = Map<string, string>;

/** What the element shows and holds with `options`, once `change` has run and all has settled. */
async function show(
	tag: string,
	options: Options,
	change?: (element: ElementNode) => void,
): Promise<State> {
	errors.length = 0;
	const shown = createElement(tag, options);
	renderer.insert(root, shown, after);
	fill(shown);
	await settle();
	change?.(shown);
	await settle();
	const state = stateOf(shown.renderable as Renderable);
	if (tag !== "frame-buffer") {
		// What a frame buffer shows is the app's to draw, after each change of its size.
		state.set("frame", frameOf());
	}
	state.set("errors", [...new Set(errors)].join());
	renderer.remove(shown);
	return state;
}

/** What an object shows and holds without the binding. */
async function showObject(object: Renderable): Promise<State> {
	setup.renderer.root.add(object);
	await settle();
	const state = stateOf(object);
	object.destroyRecursively();
	return state;
}

function createElement(tag: string, options: Options): ElementNode {
	const element = renderer.createElement(tag);
	for (const [name, value] of Object.entries(options)) {
		renderer.setAttribute(element, name, value);
	}
	return element;
}

function fill(element: ElementNode): void {
	if (element.tag === "line-number") {
		renderer.insert(element, createElement("text", { content: "a\nb\nc" }), null);
	}
	if (element.tag === "box" || element.tag === "scrollbox") {
		for (let row = 0; row < 8; row++) {
			renderer.insert(element, createElement("text", { content: `row ${row}` }), null);
		}
	}
}

async function settle(): Promise<void> {
	await setup.renderOnce();
	// An image keeps its promise once it has loaded.
	for (const image of imagesIn(setup.renderer.root)) {
		await image.loadPromise;
	}
	// A frame may start another highlight, so nothing has to go on in two of them.
	let quietFrames = 0;
	while (quietFrames < 2) {
		await setup.renderOnce();
		const busy = codesIn(setup.renderer.root).filter((code) => code.isHighlighting);
		await Promise.all(busy.map((code) => code.highlightingDone));
		quietFrames = busy.length > 0 ? 0 : quietFrames + 1;
	}
}

function frameOf(): string {
	const lines = setup.captureSpans().lines.map(({ spans }) => describeValue(spans));
	return lines.join("\n").replaceAll(/[\d.]+ms/g, "0ms");
}

function objectsIn(object: Renderable): Renderable[] {
	return [object, ...object.getChildren().flatMap(objectsIn)];
}

/** A hidden object, and what is inside it, has the layout it had before or none. */
function visibleIn(object: Renderable): Renderable[] {
	return object.visible ? [object, ...object.getChildren().flatMap(visibleIn)] : [];
}

function imagesIn(object: Renderable): ImageRenderable[] {
	return objectsIn(object).filter((inner) => inner instanceof ImageRenderable);
}

function codesIn(object: Renderable): CodeRenderable[] {
	return objectsIn(object).filter((inner) => inner instanceof CodeRenderable);
}

function stateOf(object: Renderable): State {
	const state: State = new Map();
	for (const [index, inner] of visibleIn(object).entries()) {
		for (const name of propertiesOf(inner)) {
			if (NOT_STATE.test(name) || (index > 0 && /^_?id$/.test(name))) continue;
			const value = (inner as unknown as Options)[name];
			state.set(`${index} ${name}`, describeValue(value));
		}
	}
	return state;
}

/** The names of an object's fields, and of its getters. */
function propertiesOf(object: object): Set<string> {
	const names = new Set(Object.keys(object));
	let prototype = Object.getPrototypeOf(object);
	while (prototype !== Object.prototype) {
		for (const [name, { get }] of Object.entries(Object.getOwnPropertyDescriptors(prototype))) {
			if (get !== undefined) {
				names.add(name);
			}
		}
		prototype = Object.getPrototypeOf(prototype);
	}
	return names;
}

function describeValue(value: unknown): string {
	if (value === undefined || value === null || value === false || value === "") return "none";
	if (value instanceof RGBA) return value.toString();
	if (Array.isArray(value)) return `[${value.map(describeValue).join()}]`;
	if (value instanceof Map || value instanceof Set) return describeValue([...value]);
	// An id that OpenTUI made up ends in its number.
	if (typeof value === "string") return value.replace(/^[a-z-]+-\d+$/, "made up");
	if (typeof value === "number" || typeof value === "bigint") return value.toString();
	if (typeof value !== "object") return typeof value;
	if (value === getTreeSitterClient()) return "the default client";
	if (Object.getPrototypeOf(value) !== Object.prototype) return value.constructor?.name ?? "object";
	const entries = Object.entries(value)
		.map(([name, inner]) => `${name}: ${describeValue(inner)}`)
		.filter((entry) => !entry.endsWith(": none"));
	return entries.length > 0 ? `{${entries.join()}}` : "none";
}

function differences(a: State, b: State): string[] {
	return [...new Set([...a.keys(), ...b.keys()])]
		.filter((name) => (a.get(name) ?? "none") !== (b.get(name) ?? "none"))
		.map((name) => `${name}: ${a.get(name)} | ${b.get(name)}`.slice(0, 160));
}
