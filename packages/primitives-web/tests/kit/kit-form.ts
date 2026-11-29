// A control's form side: the visually hidden input a control keeps its value in, and a field
// validator whose results the test hands back.

/**
 * The hidden `<input>` of `type` that a control renders inside `container`: a checked control's
 * checkbox or radio, or a list's text input.
 */
export function hiddenInput(
	container: ParentNode,
	type: "checkbox" | "radio" | "text" = "checkbox",
): HTMLInputElement {
	const input =
		Array.from(container.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]')).find(
			(candidate) => candidate.type === type,
		) ?? null;
	if (input === null) {
		throw new Error(`No hidden ${type} input is rendered inside the container.`);
	}
	return input;
}

/**
 * A validator that returns a promise per call, resolved by the test: `resolvers` in call order,
 * `byValue` by the value it was called with.
 */
export function deferredValidator(): {
	validate: (value: unknown) => Promise<string | null>;
	resolvers: Array<(result: string | null) => void>;
	byValue: Record<string, (result: string | null) => void>;
} {
	const resolvers: Array<(result: string | null) => void> = [];
	const byValue: Record<string, (result: string | null) => void> = {};
	const validate = (value: unknown) =>
		new Promise<string | null>((resolve) => {
			resolvers.push(resolve);
			byValue[String(value)] = resolve;
		});
	return { validate, resolvers, byValue };
}
