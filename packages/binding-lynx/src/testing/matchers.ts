import { matches } from "./queries.ts";
import type { TextMatch } from "./queries.ts";
import { elementOf, isHidden, pathToPage, ScreenElement } from "./screen-element.ts";

interface Result {
	readonly pass: boolean;
	message(): string;
}

/** What a test runner's `expect` can say of an element of `screen`. */
export interface ElementMatchers<R = void> {
	/** `screen` finds it still: it is on the page, not hidden, and in no row that was scrolled away. */
	toBeOnTheScreen(): R;
	/** Its text is all of `text`, or has what an expression matches. */
	toHaveTextContent(text: TextMatch): R;
	/** Its inline style has these values, by CSS property: `{ top: "100px" }`. */
	toHaveStyle(style: Readonly<Record<string, string>>): R;
}

export const matchers = {
	toBeOnTheScreen(received: unknown): Result {
		if (received === null) {
			return { pass: false, message: () => "Expected an element on the screen, and got null." };
		}
		const path = pathToPage(elementOf(given(received)));
		const isShown = path.length > 0 && !path.some((each) => isHidden(each));
		return result(isShown, received, "be on the screen");
	},

	toHaveTextContent(received: unknown, text: TextMatch): Result {
		const element = given(received);
		const what = `have the text ${typeof text === "string" ? JSON.stringify(text) : String(text)}`;
		return result(
			matches(element.text, text),
			received,
			`${what}, not ${JSON.stringify(element.text)}`,
		);
	},

	toHaveStyle(received: unknown, style: Readonly<Record<string, string>>): Result {
		const element = given(received);
		const wrong = Object.entries(style).filter(([name, value]) => element.style(name) !== value);
		const has = Object.keys(style).map((name) => `${name}: ${element.style(name) ?? "nothing"}`);
		return result(
			wrong.length === 0,
			received,
			`have the style ${JSON.stringify(style)}; it has ${has.join("; ")}`,
		);
	},
};

function given(received: unknown): ScreenElement {
	if (received instanceof ScreenElement) return received;
	throw new TypeError("Give `expect` an element of `screen`.");
}

function result(pass: boolean, received: unknown, what: string): Result {
	const start = given(received).toJSON().split("\n")[0]?.trim();
	return { pass, message: () => `Expected ${start} ${pass ? "not " : ""}to ${what}.` };
}
