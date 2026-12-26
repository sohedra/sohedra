import type { InputRenderable, OptimizedBuffer } from "@opentui/core";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

const BULLET = "•";

/** Draws a bullet for each cell the text of `input` takes in it, and never the text. */
function drawBullets(input: InputRenderable, buffer: OptimizedBuffer): void {
	const { editorView } = input;
	const { offsetX, width } = editorView.getViewport();
	const textWidth = editorView.getLineInfo().lineWidthCols[0] ?? 0;
	const cells = Math.max(0, Math.min(textWidth - offsetX, width));
	const { x, y, backgroundColor } = input;
	buffer.fillRect(x, y, input.width, 1, backgroundColor);
	buffer.drawText(BULLET.repeat(cells), x, y, input.textColor, backgroundColor);
}

/**
 * Hides what a text field holds while `isHidden`: OpenTUI has no password field. The field draws
 * bullets itself, so its text is in no frame, and can't be selected with the mouse.
 */
export function maskText(isHidden: () => boolean): (element: OpenTUIElement) => () => void {
	return (element) => {
		// Boundary: the element is an `<input>`; its drawing step is a hook that OpenTUI has
		// subclasses and instances replace.
		const input = element.renderable as InputRenderable;
		const drawing = input as unknown as { renderSelf: (buffer: OptimizedBuffer) => void };
		const drawText = drawing.renderSelf;
		watch(isHidden, (hidden) => {
			drawing.renderSelf = hidden
				? function (this: InputRenderable, buffer) {
						// Without a text there is only the placeholder.
						if (input.value === "") drawText.call(this, buffer);
						else drawBullets(input, buffer);
					}
				: drawText;
			input.refreshHooks();
			input.selectable = !hidden;
		});
		return () => {
			drawing.renderSelf = drawText;
		};
	};
}
