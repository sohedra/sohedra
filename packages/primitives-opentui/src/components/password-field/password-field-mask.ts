import type { CliRenderer, InputRenderable, OptimizedBuffer, RGBA } from "@opentui/core";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

const BULLET = "•";

/** `color` without any color: OpenTUI's package gives only its types here, so it is made from one. */
function clearOf(color: RGBA): RGBA {
	const clear = new (color.constructor as typeof RGBA)(color.buffer.slice());
	clear.a = 0;
	return clear;
}

/** Draws a bullet for each cell the text of `input` takes in it, and never the text. */
function drawBullets(input: InputRenderable, buffer: OptimizedBuffer): void {
	const { editorView } = input;
	const { offsetX, width } = editorView.getViewport();
	const textWidth = editorView.getLineInfo().lineWidthCols[0] ?? 0;
	const cells = Math.max(0, Math.min(textWidth - offsetX, width));
	const { x, y, focused } = input;
	// Boundary: `textColor` and `backgroundColor` tell only the colors without focus.
	const color = focused ? input["_focusedTextColor"] : input.textColor;
	const background = focused ? input["_focusedBackgroundColor"] : input.backgroundColor;
	buffer.fillRect(x, y, input.width, 1, background);
	// Blended, as OpenTUI draws a text: a field may be see-through.
	const clear = clearOf(color);
	for (let cell = 0; cell < cells; cell++) {
		buffer.setCellWithAlphaBlending(x + cell, y, BULLET, color, clear);
	}
}

/**
 * Hides what a text field holds while `isHidden`: OpenTUI has no password field. The field draws
 * bullets itself, so its text is in no frame, and can't be selected with the mouse.
 */
export function maskText(
	isHidden: () => boolean,
	renderer: CliRenderer,
): (element: OpenTUIElement) => () => void {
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
						if (input.value === "") {
							drawText.call(this, buffer);
						} else {
							drawBullets(input, buffer);
						}
					}
				: drawText;
			input.refreshHooks();
			input.selectable = !hidden;
			// What is selected already could still be copied.
			if (hidden && input.hasSelection()) {
				renderer.clearSelection();
			}
		});
		return () => {
			drawing.renderSelf = drawText;
		};
	};
}
