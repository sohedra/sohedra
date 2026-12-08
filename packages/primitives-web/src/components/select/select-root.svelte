<!--
  @component
  Groups all parts of the select. Doesn't render its own HTML element, except the hidden inputs
  that hold its value for forms.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Value = any, Multiple extends boolean | undefined = false">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectStore, type SelectStoreProps } from "@sohedra/primitives-core/select";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { fallbackEvent, type WebTypes } from "../../foundation/kernel/index.js";
	import { useListHiddenInput, webListFocus } from "../../foundation/list/index.js";
	import { usePopupRoot, usePopupRootDeps } from "../../foundation/popup/index.js";
	import { SelectFilterProviderContext, SelectRootContext } from "./select-context.js";
	import type { SelectRootProps } from "./select-types.js";

	// 1. Props
	let {
		id,
		value = $bindable(),
		defaultValue,
		onValueChange,
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		name,
		form,
		autoComplete,
		disabled,
		readOnly,
		required,
		modal,
		inputRef = $bindable(null),
		items,
		multiple,
		itemToStringLabel,
		itemToStringValue,
		isItemEqualToValue,
		highlightItemOnHover,
		onItemHighlighted,
		children,
	}: SelectRootProps<Value, Multiple> = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = new SelectStore<WebTypes>(
		// Boundary: the public props are typed by `Value` and `Multiple`; the store holds the same
		// values as `unknown`, so they cross here in one cast.
		() =>
			({
				defaultValue,
				onValueChange,
				defaultOpen,
				triggerId: undefined,
				defaultTriggerId: undefined,
				onOpenChange,
				onOpenChangeComplete,
				id,
				name,
				disabled,
				readOnly,
				required,
				modal,
				multiple,
				highlightItemOnHover,
				onItemHighlighted,
				items,
				itemToStringLabel,
				itemToStringValue,
				isItemEqualToValue,
			}) as SelectStoreProps<WebTypes>,
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			value: bound(
				() => value,
				// Boundary: the store writes back a value of the type it was given.
				(next) => (value = next as typeof value),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			defaultId: sohedraId(uid),
			listFocus: webListFocus,
			changeEvent: fallbackEvent,
			filter: SelectFilterProviderContext.current(),
			...usePopupRootDeps(sohedraId(uid, "popup")),
		},
	);
	select.connect();
	SelectRootContext.set(select);
	// The provider is this select's: a select nested inside it stays plain.
	SelectFilterProviderContext.set(null);

	// 3. Shared behaviours
	usePopupRoot(select.popup);
	const input = bound(
		() => inputRef,
		(element) => (inputRef = element),
	);
	const hidden = useListHiddenInput(select, () => ({ form, autoComplete, inputRef: input }));

	// 4. Own wiring
	/** Closes the select. */
	export function close(): void {
		select.close(fallbackEvent());
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		select.popup.unmount();
	}
</script>

<!-- No whitespace between the nodes: it would render text beside the select's parts. -->
{@render children?.()}<input {...hidden.input} />{#each hidden.values as serialized}<input
		{...hidden.each}
		value={serialized}
	/>{/each}
