import { shownChildren } from "./lynx/engine.ts";
import type { TestElement } from "./lynx/engine.ts";

const wrapped = new WeakMap<TestElement, ScreenElement>();
const inside = new WeakMap<ScreenElement, TestElement>();

/** An element on the screen, to read from. The same element is always the same object. */
export class ScreenElement {
	/** Its tag, such as `"view"`. */
	readonly tag: string;

	private constructor(element: TestElement) {
		this.tag = element.tag;
		inside.set(this, element);
	}

	static of(element: TestElement): ScreenElement {
		const known = wrapped.get(element);
		if (known !== undefined) return known;
		const made = new ScreenElement(element);
		wrapped.set(element, made);
		return made;
	}

	/** All the text in it, as the user reads it. */
	get text(): string {
		return textOf(elementOf(this));
	}

	/** Its attribute `name`, as Lynx has it: `undefined` without one. */
	attribute(name: string): unknown {
		const element = elementOf(this);
		if (name === "id") return element.id;
		if (name === "class") return element.classes;
		if (name.startsWith("data-")) return element.dataset[name.slice("data-".length)];
		return element.attributes.get(name);
	}

	/** Its inline style's `property`, without what a style sheet gives it. */
	style(property: string): string | undefined {
		return styleOf(elementOf(this), property);
	}

	get parent(): ScreenElement | null {
		const { parent } = elementOf(this);
		return parent === undefined ? null : ScreenElement.of(parent);
	}

	get children(): readonly ScreenElement[] {
		return shownChildren(elementOf(this))
			.filter(({ tag }) => tag !== "raw-text")
			.map((child) => ScreenElement.of(child));
	}

	/** What a failed assertion prints. */
	toJSON(): string {
		return printed(elementOf(this));
	}
}

export function elementOf(element: ScreenElement): TestElement {
	const found = inside.get(element);
	if (found === undefined) throw new TypeError("This isn't an element of `screen`.");
	return found;
}

/** An input's text is what the user typed. */
export function textOf(element: TestElement): string {
	if (element.field !== undefined) return element.field.text;
	const own = element.attributes.get("text");
	const children = shownChildren(element).map((child) => textOf(child));
	return [typeof own === "string" ? own : "", ...children].join("");
}

export function styleOf(element: TestElement, property: string): string | undefined {
	const added = element.addedStyles.get(property);
	if (added !== undefined) return added;
	const { styles } = element;
	if (typeof styles === "object") {
		const value: unknown = Reflect.get(styles, property);
		return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
	}
	const found = styles
		.split(";")
		.map((declaration) => declaration.split(/:(.*)/s).map((part) => part.trim()))
		.findLast(([name]) => name === property);
	return found?.[1];
}

/** Whether `screen` leaves the element out, with all that is in it. */
export function isHidden(element: TestElement): boolean {
	return hasNoBox(element) || element.attributes.get("accessibility-elements-hidden") === true;
}

export function hasNoBox(element: TestElement): boolean {
	return styleOf(element, "display") === "none";
}

/**
 * The element and those around it, up to the page. Empty when it is off the page, or in a list's row
 * that is off the screen.
 */
export function pathToPage(element: TestElement): readonly TestElement[] {
	const path = [element];
	let top = element;
	while (top.parent !== undefined && shownChildren(top.parent).includes(top)) {
		top = top.parent;
		path.push(top);
	}
	return top.tag === "page" ? path : [];
}

/** The elements as markup, one on each line. */
export function printed(element: TestElement, indent = ""): string {
	if (element.tag === "raw-text") return indent + textOf(element);
	const attributes = [
		["id", element.id],
		["style", typeof element.styles === "string" ? element.styles : JSON.stringify(element.styles)],
		...element.attributes,
		...Object.entries(element.dataset).map(([name, value]) => [`data-${name}`, value]),
	]
		.filter(([, value]) => value !== undefined && value !== "")
		.map(([name, value]) => ` ${String(name)}=${JSON.stringify(value)}`)
		.join("");
	const children = shownChildren(element).map((child) => printed(child, `${indent}  `));
	const start = `${indent}<${element.tag}${attributes}`;
	if (children.length === 0) return `${start} />`;
	return [`${start}>`, ...children, `${indent}</${element.tag}>`].join("\n");
}
