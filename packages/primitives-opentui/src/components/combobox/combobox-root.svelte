<!--
  @component
  Groups all parts of the combobox. Doesn't render its own element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script
	lang="ts"
	generics="Value = unknown, Multiple extends boolean | undefined = false, Item = Value"
>
	import { ComboboxStore, type ComboboxStoreProps } from "@sohedra/primitives-core/combobox";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { elementOf } from "@sohedra/svelte-opentui";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { DirectionContext, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { terminalListFocus } from "../../foundation/list/index.js";
	import {
		PopupDialogContext,
		usePopupRoot,
		usePopupRootDeps,
	} from "../../foundation/popup/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import { useComboboxField } from "./combobox-field.svelte.js";
	import { isComboboxOwnPress } from "./combobox-outside-press.js";
	import { comboboxPlatformView } from "./combobox-platform-view.js";
	import type { ComboboxRootProps } from "./combobox-types.js";

	// 1. Props
	let {
		id,
		value = $bindable(),
		defaultValue,
		onValueChange,
		inputValue = $bindable(),
		defaultInputValue,
		onInputValueChange,
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		onItemHighlighted,
		name,
		disabled,
		readOnly,
		required,
		multiple,
		virtualized,
		items,
		filteredItems,
		filter,
		openOnInputClick,
		autoHighlight,
		highlightItemOnHover,
		loopFocus,
		itemToStringLabel,
		itemToStringValue,
		isItemEqualToValue,
		inline,
		modal,
		limit,
		locale,
		children,
	}: ComboboxRootProps<Value, Multiple, Item> = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = DirectionContext.current();
	const deps = usePopupRootDeps(sohedraId(uid, "popup"));
	const combobox: ComboboxStore<OpenTUITypes> = new ComboboxStore<OpenTUITypes>(
		// Boundary: the public props are typed by `Value`, `Multiple` and `Item`; the store holds
		// the same values as `unknown`, so they cross here in one cast.
		() =>
			({
				defaultValue,
				onValueChange,
				defaultInputValue,
				onInputValueChange,
				defaultOpen,
				onOpenChange,
				onOpenChangeComplete,
				onItemHighlighted,
				id,
				name,
				form: undefined,
				disabled,
				readOnly,
				required,
				multiple,
				grid: undefined,
				virtualized,
				items,
				filteredItems,
				filter,
				mode: undefined,
				openOnInputClick,
				autoHighlight,
				keepHighlight: undefined,
				highlightItemOnHover,
				loopFocus,
				itemToStringLabel,
				itemToStringValue,
				isItemEqualToValue,
				inline,
				modal,
				limit,
				locale,
				submitOnItemClick: undefined,
				rtl: direction.direction === "rtl",
			}) as ComboboxStoreProps<OpenTUITypes>,
		{
			variant: "combobox",
			open: bound(
				() => open,
				(next) => (open = next),
			),
			value: bound(
				() => value,
				// Boundary: the store writes back a value of the type it was given.
				(next) => (value = next as typeof value),
			),
			inputValue: bound(
				() => inputValue,
				(next) => (inputValue = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			defaultId: sohedraId(uid),
			listFocus: terminalListFocus,
			platformView: comboboxPlatformView(() => combobox, {
				inDialog: PopupDialogContext.getOr(null) !== null,
			}),
			...deps,
		},
	);
	combobox.connect();
	ComboboxRootContext.set(combobox);

	// 3. Shared behaviours
	// A press on the combobox's own controls outside the popup doesn't dismiss it.
	usePopupRoot(combobox.popup, {
		dismissible: (event) => !isComboboxOwnPress(combobox, elementOf(event.target)),
	});
	useComboboxField(combobox);

	// 4. Own wiring
	/** Closes the combobox. */
	export function close(): void {
		combobox.close(deps.platform.events.none());
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		combobox.popup.unmount();
	}
</script>

{@render children?.()}
