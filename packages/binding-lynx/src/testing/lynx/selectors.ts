import type { TestElement } from "./engine.ts";

// How Lynx reads and matches a selector (`select_element_token.cc`, `fiber_element_selector.cc`):
// less than CSS. Where Lynx finds nothing for one it can't read, this throws, so a test sees it.

type Test = (element: TestElement) => boolean;

/** One part of a selector: `view.row` in `view.row > text`. */
interface Step {
	readonly tests: readonly Test[];
	/** Whether the next step is only of children. */
	readonly isParent: boolean;
}

const NAME = String.raw`[^\s.#:*+~()[\]"'>,]+`;
const COMPOUND = new RegExp(
	String.raw`^(?:[a-z][\w-]*)?(?:[.#]${NAME}|\[[\w-]+(?:[*^$]?=[^\]"']*)?\])*$`,
	"i",
);
const TESTS = new RegExp(
	String.raw`(?<attribute>\[(?<name>[\w-]+)(?:(?<how>[*^$]?)=(?<value>[^\]]*))?\])|(?<kind>[.#]?)(?<own>[^.#[]+)`,
	"g",
);

/** Every element that `selector` matches, `root` itself among them, in the page's order. */
export function selectAll(root: TestElement, selector: string): TestElement[] {
	const found = new Set(read(selector).flatMap((steps) => [...matching(root, steps)]));
	return [...inOrder(root)].filter((element) => found.has(element));
}

/** The element that Lynx finds first; `root` itself may be it. */
export function selectFirst(root: TestElement, selector: string): TestElement | undefined {
	for (const steps of read(selector)) {
		for (const element of matching(root, steps)) {
			return element;
		}
	}
	return undefined;
}

function read(selector: string): Step[][] {
	return selector.split(",").map((one) => {
		const parts = one.trim().split(/\s*(>>>|>)\s*|\s+/);
		const steps: Step[] = [];
		// Every other part is what is between two steps.
		for (let index = 0; index < parts.length; index += 2) {
			const compound = parts[index] ?? "";
			if (compound === "" || !COMPOUND.test(compound)) {
				throw new Error(
					`Lynx can't read the selector ${JSON.stringify(selector)}. It knows tags, .class, #id and [name=value] without quotes, with a space or > between them.`,
				);
			}
			steps.push({ tests: testsOf(compound), isParent: parts[index + 1] === ">" });
		}
		return steps;
	});
}

function testsOf(compound: string): Test[] {
	return [...compound.matchAll(TESTS)].map(({ groups = {} }): Test => {
		const { name, how = "", value, kind, own = "" } = groups;
		if (name !== undefined) return (element) => hasAttribute(element, name, how, value);
		if (kind === ".") return ({ classes }) => classes.split(/\s+/).includes(own);
		if (kind === "#") return ({ id }) => id === own;
		return ({ tag }) => tag === own;
	});
}

function hasAttribute(
	{ attributes, dataset }: TestElement,
	name: string,
	how: string,
	value: string | undefined,
): boolean {
	const own = name.startsWith("data-") ? dataset[name.slice("data-".length)] : attributes.get(name);
	if (own === undefined) return false;
	if (value === undefined) return true;
	// Lynx compares only text: any other value is empty to it.
	const text = typeof own === "string" ? own : "";
	switch (how) {
		case "*":
			return text.includes(value);
		case "^":
			return text.startsWith(value);
		case "$":
			return text.endsWith(value);
		default:
			return text === value;
	}
}

/** The elements that match the last of `steps`, in the order Lynx comes to them. */
function* matching(
	element: TestElement,
	[step, ...later]: readonly Step[],
	onlyItself = false,
): Generator<TestElement> {
	if (step === undefined) return;
	if (step.tests.every((test) => test(element))) {
		if (later.length === 0) {
			yield element;
		}
		for (const child of element.children) {
			yield* matching(child, later, step.isParent);
		}
	}
	if (onlyItself) return;
	for (const child of element.children) {
		yield* matching(child, [step, ...later]);
	}
}

function* inOrder(element: TestElement): Generator<TestElement> {
	yield element;
	for (const child of element.children) {
		yield* inOrder(child);
	}
}
