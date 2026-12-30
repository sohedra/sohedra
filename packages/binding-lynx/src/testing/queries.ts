import { realTime, realWait } from "./globals.ts";
import type { TestElement } from "./lynx/engine.ts";
import { shownChildren } from "./lynx/engine.ts";
import { currentPage } from "./page.ts";
import { elementOf, isHidden, printed, ScreenElement, textOf } from "./screen-element.ts";

/** Text to find: all of it, with spaces and line breaks as one space, or what an expression matches. */
export type TextMatch = string | RegExp;

export interface RoleOptions {
	/** What a screen reader calls it: its label, or else its text. */
	readonly name?: TextMatch;
}

/** The arguments of each way to find an element. */
interface Finds {
	/** By what a screen reader says it is: `"button"`, `"switch"`. */
	Role: [role: string, options?: RoleOptions];
	/** By its `accessibility-label`. */
	LabelText: [label: TextMatch];
	/** By its text: the `<text>` that has it. */
	Text: [text: TextMatch];
	/** By its `data-testid`: for what a user can't name. */
	TestId: [id: string];
}

type Queries = {
	/** The one element that matches. Throws for none, or for more than one. */
	[Kind in keyof Finds as `getBy${Kind}`]: (...args: Finds[Kind]) => ScreenElement;
} & {
	/** Every element that matches, in order. Throws for none. */
	[Kind in keyof Finds as `getAllBy${Kind}`]: (...args: Finds[Kind]) => ScreenElement[];
} & {
	/** The one element that matches, or `null`: to say that something isn't there. */
	[Kind in keyof Finds as `queryBy${Kind}`]: (...args: Finds[Kind]) => ScreenElement | null;
} & {
	/** Every element that matches, in order; none is an empty list. */
	[Kind in keyof Finds as `queryAllBy${Kind}`]: (...args: Finds[Kind]) => ScreenElement[];
} & {
	/** Waits up to a second for the one element that matches. */
	[Kind in keyof Finds as `findBy${Kind}`]: (...args: Finds[Kind]) => Promise<ScreenElement>;
} & {
	/** Waits up to a second until an element matches, and gives every one that does. */
	[Kind in keyof Finds as `findAllBy${Kind}`]: (...args: Finds[Kind]) => Promise<ScreenElement[]>;
};

export interface Screen extends Queries {
	/** Prints what is on the screen. */
	debug(): void;
}

const LONGEST_WAIT = 1000;

const matchers: {
	[Kind in keyof Finds]: (...args: Finds[Kind]) => (element: TestElement) => boolean;
} = {
	Role(role, { name } = {}) {
		return (element) => {
			return roleOf(element) === role && (name === undefined || matches(nameOf(element), name));
		};
	},
	LabelText(label) {
		return ({ attributes }) => {
			const own = attributes.get("accessibility-label");
			return typeof own === "string" && matches(own, label);
		};
	},
	Text(text) {
		return (element) => {
			return /^(?:x-)?(?:inline-)?text$/.test(element.tag) && matches(textOf(element), text);
		};
	},
	TestId(id) {
		return ({ dataset }) => dataset["testid"] === id;
	},
};

/** The same searches inside `element` only, such as one row of a list. */
export function within(element: ScreenElement): Queries {
	return queriesIn(() => elementOf(element));
}

/** What the user sees of the page. */
export const screen: Screen = {
	...queriesIn(pageElement),
	debug: () => console.log(shown(pageElement())),
};

function pageElement(): TestElement {
	const { engine } = currentPage();
	return engine.inspect(engine.page);
}

function queriesIn(root: () => TestElement): Queries {
	const queries = Object.entries(matchers).flatMap(([kind, matcher]) => {
		// Boundary: the names and arguments pair up as `Queries` says.
		const matching = matcher as (...args: unknown[]) => (element: TestElement) => boolean;
		const all = (args: unknown[]): ScreenElement[] => {
			return visibleIn(root(), matching(...args)).map((element) => ScreenElement.of(element));
		};
		const problem = (args: unknown[], count: number): Error => {
			const what = `${kind} ${args.map((arg) => described(arg)).join(", ")}`;
			const found = count === 0 ? "No element has" : `${count} elements have`;
			const error = new Error(`${found} the ${what}. On the screen:\n\n${shown(root())}`);
			error.name = "QueryError";
			return error;
		};
		const query = (args: unknown[]): ScreenElement | null => {
			const found = all(args);
			if (found.length > 1) throw problem(args, found.length);
			return found[0] ?? null;
		};
		const get = (args: unknown[]): ScreenElement => {
			const found = query(args);
			if (found === null) throw problem(args, 0);
			return found;
		};
		const getAll = (args: unknown[]): ScreenElement[] => {
			const found = all(args);
			if (found.length === 0) throw problem(args, 0);
			return found;
		};
		return [
			[`queryBy${kind}`, (...args: unknown[]) => query(args)],
			[`queryAllBy${kind}`, (...args: unknown[]) => all(args)],
			[`getBy${kind}`, (...args: unknown[]) => get(args)],
			[`getAllBy${kind}`, (...args: unknown[]) => getAll(args)],
			[
				`findBy${kind}`,
				async (...args: unknown[]) => {
					await waitUntil(() => query(args) !== null);
					return get(args);
				},
			],
			[
				`findAllBy${kind}`,
				async (...args: unknown[]) => {
					await waitUntil(() => all(args).length > 0);
					return getAll(args);
				},
			],
		];
	});
	// Boundary: made from every kind of `Finds`, under the names `Queries` gives them.
	return Object.fromEntries(queries) as Queries;
}

/** Waits until `isThere`, or for `LONGEST_WAIT`. */
async function waitUntil(isThere: () => boolean): Promise<void> {
	const end = realTime() + LONGEST_WAIT;
	await currentPage().settled();
	while (!isThere() && realTime() < end) {
		await realWait(10);
		await currentPage().settled();
	}
}

/** The innermost elements that match, without what is hidden from the user. */
function visibleIn(root: TestElement, isMatch: (element: TestElement) => boolean): TestElement[] {
	return shownChildren(root).flatMap((child) => {
		if (isHidden(child)) return [];
		const deeper = visibleIn(child, isMatch);
		return deeper.length === 0 && isMatch(child) ? [child] : deeper;
	});
}

/**
 * Lynx has two attributes for it: a description names what no trait does, such as a switch. A list
 * of traits starts with the role, and its states follow: `button,selected`.
 */
function roleOf(element: TestElement): unknown {
	const description = element.attributes.get("accessibility-role-description");
	if (description != null) return description;
	const traits = element.attributes.get("accessibility-traits");
	return typeof traits === "string" ? traits.split(",")[0] : traits;
}

function nameOf(element: TestElement): string {
	const label = element.attributes.get("accessibility-label");
	return typeof label === "string" ? label : textOf(element);
}

export function matches(text: string, wanted: TextMatch): boolean {
	const read = text.trim().replace(/\s+/g, " ");
	return typeof wanted === "string" ? read === wanted : read.search(wanted) !== -1;
}

function described(arg: unknown): string {
	if (arg instanceof RegExp) return String(arg);
	if (typeof arg === "object" && arg !== null) {
		return Object.entries(arg)
			.map(([key, value]) => `${key} ${described(value)}`)
			.join(", ");
	}
	return JSON.stringify(arg);
}

function shown(root: TestElement): string {
	return shownChildren(root)
		.map((child) => printed(child))
		.join("\n");
}
