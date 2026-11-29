<!--
  @component
  A native input element that integrates with Toolbar navigation. Renders an `<input>` element.
-->
<script lang="ts">
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";
	import { BROWSER } from "esm-env";
	import type { Attachment } from "svelte/attachments";

	import { focusableWhenDisabledProps } from "../../foundation/button/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		type WebTypes,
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
	const item = new ToolbarItemStore<WebTypes>(() => ({ disabled, focusableWhenDisabled }), {
		root,
		group: ToolbarGroupContext.getOr(null),
	});

	// 3. Shared behaviours
	// The toolbar's keys leave the caret's arrows to the input.
	const rovingItem = useRovingFocusItem({ roving: root.roving, entry: item.entry });

	// 4. Own wiring
	// Pointer presses and clicks do nothing while disabled.
	const preventWhenDisabled = (event: Event): void => {
		if (item.disabled) {
			event.preventDefault();
		}
	};

	// `defaultValue` is the element's property, which a render snippet's spread and the default
	// `<input>` both drop, so it is set as the property; the server renders it as `value`.
	const attachDefaultValue: Attachment<HTMLElement> = (element) => {
		if (defaultValue !== undefined && "defaultValue" in element) {
			// Boundary: `HTMLElement` has no `defaultValue`; an input or a textarea has it.
			(element as HTMLInputElement).defaultValue = String(defaultValue);
		}
	};
	const defaultValueProps = attachmentProps(attachDefaultValue);

	const own = $derived(
		mergePropsN([
			rovingItem.props,
			{
				onclick: preventWhenDisabled,
				onpointerdown: preventWhenDisabled,
				...(!BROWSER && defaultValue !== undefined ? { value: defaultValue } : undefined),
			},
			defaultValueProps,
		]),
	);
	// After the user's props: `aria-disabled` and the keys a focusable disabled input blocks. It
	// never gets the native `disabled`, and an IME commits text a canceled keydown never stops,
	// so a disabled input is also read-only, in the browser only.
	const focusable = $derived({
		...focusableWhenDisabledProps({
			composite: true,
			disabled: item.disabled,
			focusableWhenDisabled: item.focusableWhenDisabled,
			native: false,
		}),
		...(BROWSER && item.disabled ? { readonly: true } : undefined),
	});
</script>

<Part tag="input" bind:ref state={item.state} {...own} user={rest} after={focusable} />
