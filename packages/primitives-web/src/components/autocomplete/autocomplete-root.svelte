<!--
  @component
  Groups all parts of the autocomplete. Doesn't render its own HTML element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="ItemValue = unknown">
	import { ComboboxStore, type ComboboxStoreProps } from "@sohedra/primitives-core/combobox";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { DirectionContext, fallbackEvent, type WebTypes } from "../../foundation/kernel/index.js";
	import { webListFocus } from "../../foundation/list/index.js";
	import { usePopupRoot, usePopupRootDeps } from "../../foundation/popup/index.js";
	import { ComboboxRootContext } from "../combobox/combobox-context.js";
	import { useComboboxHiddenInput } from "../combobox/combobox-hidden-input.js";
	import { isComboboxOwnPress } from "../combobox/combobox-outside-press.js";
	import { comboboxPlatformView } from "../combobox/combobox-platform-view.js";
	import type { AutocompleteRootProps } from "./autocomplete-types.js";

	// 1. Props
	let {
		id,
		value = $bindable(),
		defaultValue,
		onValueChange,
		mode,
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		onItemHighlighted,
		name,
		form,
		disabled,
		readOnly,
		required,
		inputRef = $bindable(null),
		grid,
		virtualized,
		items,
		filteredItems,
		filter,
		openOnInputClick = false,
		autoHighlight,
		keepHighlight,
		highlightItemOnHover,
		loopFocus,
		itemToStringValue,
		inline,
		modal,
		limit,
		locale,
		submitOnItemClick,
		children,
	}: AutocompleteRootProps<ItemValue> = $props();

	const uid = $props.id();

	// 2. Store and context
	// A combobox that selects nothing: the input's text is its value, which `bind:value` holds.
	const direction = DirectionContext.current();
	// The input value's binding of the store's other variant, which an autocomplete leaves unset.
	const unused = bound<string | undefined>(
		() => undefined,
		() => {},
	);
	const combobox: ComboboxStore<WebTypes> = new ComboboxStore<WebTypes>(
		// Boundary: the public props are typed by `ItemValue`; the store holds the same values as
		// `unknown`, so they cross here in one cast.
		() =>
			({
				defaultValue,
				onValueChange,
				defaultInputValue: undefined,
				onInputValueChange: undefined,
				defaultOpen,
				onOpenChange,
				onOpenChangeComplete,
				onItemHighlighted,
				id,
				name,
				form,
				disabled,
				readOnly,
				required,
				multiple: false,
				grid,
				virtualized,
				items,
				filteredItems,
				filter,
				mode,
				openOnInputClick,
				autoHighlight,
				keepHighlight,
				highlightItemOnHover,
				loopFocus,
				itemToStringLabel: itemToStringValue,
				itemToStringValue,
				isItemEqualToValue: undefined,
				inline,
				modal,
				limit,
				locale,
				submitOnItemClick,
				rtl: direction.direction === "rtl",
			}) as ComboboxStoreProps<WebTypes>,
		{
			variant: "autocomplete",
			open: bound(
				() => open,
				(next) => (open = next),
			),
			value: bound(
				() => value,
				// Boundary: the store writes back the input's text.
				(next) => (value = next as typeof value),
			),
			inputValue: unused,
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			defaultId: sohedraId(uid),
			listFocus: webListFocus,
			changeEvent: fallbackEvent,
			platformView: comboboxPlatformView(() => combobox),
			...usePopupRootDeps(sohedraId(uid, "popup")),
		},
	);
	combobox.connect();
	ComboboxRootContext.set(combobox);

	// 3. Shared behaviours
	// A press on the autocomplete's own controls outside the popup doesn't dismiss it.
	usePopupRoot(combobox.popup, { dismissible: (event) => !isComboboxOwnPress(combobox, event) });
	const input = bound(
		() => inputRef,
		(element) => (inputRef = element),
	);
	const hidden = useComboboxHiddenInput(combobox, () => ({
		form,
		autoComplete: undefined,
		inputRef: input,
	}));

	// 4. Own wiring
	/** Closes the autocomplete. */
	export function close(): void {
		combobox.close(fallbackEvent());
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		combobox.popup.unmount();
	}
</script>

<!-- No whitespace between the nodes: it would render text beside the autocomplete's parts. -->
{@render children?.()}<input {...hidden.input} />
