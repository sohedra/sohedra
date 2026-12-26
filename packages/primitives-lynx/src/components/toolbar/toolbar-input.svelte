<!--
  @component
  A text field that integrates with Toolbar navigation. Renders an `<input>` element.
-->
<script lang="ts">
	import type { CaretPosition } from "@sohedra/primitives-core/foundation/composite";
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";
	import type { LynxElements } from "@sohedra/svelte-lynx";

	import { useRovingFocusItem } from "../../foundation/composite/index.js";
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
	const item = new ToolbarItemStore<LynxTypes>(() => ({ disabled, focusableWhenDisabled }), {
		root,
		group: ToolbarGroupContext.getOr(null),
	});

	// Lynx answers a question for the caret too late for a key, so it is kept as Lynx tells of it.
	let caret: CaretPosition = { selectionStart: 0, selectionEnd: 0, length: 0 };
	/** The text the user left in the field, once it was changed. */
	let typed: string | undefined;
	const oninput: LynxElements["input"]["oninput"] = ({ detail }) => {
		const { selectionStart, selectionEnd, value } = detail;
		typed = value;
		caret = { selectionStart, selectionEnd, length: value.length };
	};
	const onselection: LynxElements["input"]["onselection"] = ({ detail }) => {
		const { selectionStart, selectionEnd } = detail;
		// Lynx leaves the text out here; one that something else in the field writes is unknown.
		const text = rest.value ?? typed ?? defaultValue;
		const length = text == null ? Math.max(caret.length, selectionEnd) : String(text).length;
		caret = { selectionStart, selectionEnd, length };
	};

	// 3. Shared behaviours
	const roving = useRovingFocusItem({ roving: root.roving, entry: item.entry }, () => ({
		disabled: item.disabled,
		unfocusable: item.disabled && !item.focusableWhenDisabled,
		label: undefined,
		caret: () => (item.disabled ? null : caret),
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
		onselection,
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
