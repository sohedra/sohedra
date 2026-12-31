<!--
  @component
  A text field that integrates with Toolbar navigation. Renders an `<input>` element.
-->
<script lang="ts">
	import type { InputRenderable, KeyEvent, MouseEvent, PasteEvent } from "@opentui/core";
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { attachRovingItem, useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarInputProps } from "./toolbar-types.js";

	// 1. Props
	let {
		disabled,
		focusableWhenDisabled,
		defaultValue,
		ref = $bindable(null),
		...rest
	}: ToolbarInputProps = $props();

	// 2. Store and context
	const root = ToolbarRootContext.get("Toolbar.Input");
	const fieldset = useFieldsetButton();
	const item = new ToolbarItemStore<OpenTUITypes>(
		() => ({
			disabled: disabled || fieldset.disabled,
			focusableWhenDisabled: fieldset.disabled ? false : focusableWhenDisabled,
		}),
		{ root, group: ToolbarGroupContext.getOr(null) },
	);
	let input: InputRenderable | null = null;
	const attachment = attachmentProps((element: OpenTUIElement) => {
		// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
		input = element.renderable as InputRenderable;
		return () => (input = null);
	});
	/** The caret, in cells, as OpenTUI counts it. */
	function readCaret() {
		// Up and Down don't move the caret of a one-line field.
		if (input === null || item.disabled || root.orientation === "vertical") return null;
		const { cursorOffset, editorView } = input;
		const { start, end } = input.getSelection() ?? { start: cursorOffset, end: cursorOffset };
		const length = editorView.getLineInfo().lineWidthCols[0] ?? 0;
		// OpenTUI lays text out left to right only.
		return { selectionStart: start, selectionEnd: end, length, rtl: false };
	}

	// 3. Shared behaviours
	const roving = useRovingFocusItem({ roving: root.roving, entry: item.entry }, () => ({
		disabled: item.disabled,
		unfocusable: item.disabled && !item.focusableWhenDisabled,
		label: undefined,
		caret: readCaret,
	}));

	// 4. Own wiring
	// OpenTUI has no disabled field: a focusable disabled one keeps focus and takes no text.
	const keepText = (event: KeyEvent | PasteEvent) => {
		if (item.disabled && !("name" in event && event.name === "tab")) {
			event.preventDefault();
		}
	};
	// Nor does a click give it focus.
	const keepFocus = (event: MouseEvent) => {
		if (item.disabled) {
			event.preventDefault();
		}
	};
	const own = mergePropsN([
		{
			onKeyDown: keepText,
			onPaste: keepText,
			onMouseDown: keepFocus,
			// The text that a key selected as it came would stay marked.
			onBlur: () => void input?.clearSelection(),
		},
		attachmentProps(attachRovingItem(roving)),
		attachment,
	]);
</script>

<Part
	tag="input"
	bind:ref
	state={item.state}
	{...defaultValue === undefined ? undefined : { value: defaultValue }}
	{...item.disabled && !item.focusableWhenDisabled ? { focusable: false } : undefined}
	{...own}
	user={rest}
/>
