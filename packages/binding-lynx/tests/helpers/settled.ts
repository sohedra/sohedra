/** How `answer` settles, caught as soon as it is made: it may reject inside a patch. */
export function settled(
	answer: Promise<unknown>,
): Promise<{ value: unknown } | { error: unknown }> {
	return answer.then(
		(value) => ({ value }),
		(error: unknown) => ({ error }),
	);
}
