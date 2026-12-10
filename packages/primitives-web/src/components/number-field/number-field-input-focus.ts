// Focusing the number field's input, as Root's hidden input, the steppers and the scrub area do.

/**
 * Focuses the number field's input with the caret at the end. Programmatic focus would leave it
 * at the start (Chrome, Firefox) or select the text (Safari); every engine restores a stored
 * selection on `focus()`, and a selection the consumer sets in `onfocus` still wins.
 */
export function focusInputAtEnd(input: Element | null): void {
	if (!input || !("setSelectionRange" in input)) {
		return;
	}
	const textInput = input as HTMLInputElement;
	const length = textInput.value.length;
	textInput.setSelectionRange(length, length);
	textInput.focus();
}
