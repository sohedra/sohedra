<!--
  @component
  A text field that integrates with Toolbar navigation. Renders an `<input>` element.
-->
<script lang="ts">
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";
	import type { LynxElements, LynxEvent } from "@sohedra/svelte-lynx";

	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		Part,
		type LynxTypes,
		type Props,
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
	const item = new ToolbarItemStore<LynxTypes>(
		() => ({
			disabled: disabled || fieldset.disabled,
			focusableWhenDisabled: fieldset.disabled ? false : focusableWhenDisabled,
		}),
		{ root, group: ToolbarGroupContext.getOr(null) },
	);

	// Lynx answers a question for the caret too late for a key, so it is kept as Lynx tells of it.
	let caret: { selectionStart: number; selectionEnd: number } | null = null;
	/** The text in the field, as Lynx last said. */
	let text = "";
	const oninput: LynxElements["input"]["oninput"] = ({ detail }) => {
		const { selectionStart, selectionEnd, value } = detail;
		text = value;
		caret = { selectionStart, selectionEnd };
	};
	// Only a desktop sends keys, and it tells of a caret that moved by this name.
	const onselectionchange = ({ detail }: LynxEvent<{ start: number; end: number }>) => {
		caret = { selectionStart: detail.start, selectionEnd: detail.end };
	};

	// 3. Shared behaviours
	const roving = useRovingFocusItem({ roving: root.roving, entry: item.entry }, () => ({
		disabled: item.disabled,
		unfocusable: item.disabled && !item.focusableWhenDisabled,
		label: undefined,
		caret: () =>
			item.disabled || !caret ? null : { ...caret, length: String(rest.value ?? text).length },
		onFocus({ detail }) {
			// Boundary: a text field tells of its text with its focus.
			text = (detail as { value: string }).value;
			// Lynx puts the caret at the end of the text at the first focus, and doesn't say so.
			caret ??= { selectionStart: text.length, selectionEnd: text.length };
		},
	}));
	const attachment = attachmentProps(roving.attach);

	// 4. Own wiring
	// Both only while they are on: off, they would undo those of a NumberField.Input it renders.
	const field = $derived<Props>({
		"default-value": defaultValue,
		...(item.disabled && !item.focusableWhenDisabled ? { disabled: true } : undefined),
		// Focusable while disabled, it takes focus and no text.
		...(item.disabled ? { readonly: true } : undefined),
		oninput,
		onselectionchange,
	});
</script>

<Part
	tag="input"
	bind:ref
	state={item.state}
	{...field}
	{...roving.props}
	{...attachment}
	user={rest}
/>
