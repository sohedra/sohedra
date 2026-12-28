<!--
  @component
  Groups all parts of the select. Doesn't render its own element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<!-- `any` for a value whose type nothing tells, as a bare `Select.Root` has. -->
<script lang="ts" generics="Value = any, Multiple extends boolean | undefined = false">
	import { bound, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectStore, type SelectStoreProps } from "@sohedra/primitives-core/select";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { isPhone, type LynxTypes } from "../../foundation/kernel/index.js";
	import { isTriggerPress, lynxListFocus } from "../../foundation/list/index.js";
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
		disabled,
		readOnly,
		required,
		modal,
		items,
		multiple,
		itemToStringLabel,
		itemToStringValue,
		isItemEqualToValue,
		onItemHighlighted,
		children,
	}: SelectRootProps<Value, Multiple> = $props();

	const uid = $props.id();

	// 2. Store and context
	const deps = usePopupRootDeps(sohedraId(uid, "popup"));
	const select = new SelectStore<LynxTypes>(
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
				highlightItemOnHover: undefined,
				onItemHighlighted,
				items,
				itemToStringLabel,
				itemToStringValue,
				isItemEqualToValue,
			}) as SelectStoreProps<LynxTypes>,
		{
			...deps,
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
			listFocus: lynxListFocus,
			filter: SelectFilterProviderContext.current(),
		},
	);
	select.connect();
	SelectRootContext.set(select);
	// The provider is this select's: a select nested inside it stays plain.
	SelectFilterProviderContext.set(null);

	// 3. Shared behaviours
	usePopupRoot(select.popup, { dismissible: () => !isTriggerPress(select.popup) });

	// 4. Own wiring
	const { tree, focus } = deps.platform;
	/** Whether the trigger or the popup has the focus, which a phone tells of no view. */
	const hasFocus = $derived(
		!isPhone() &&
			(tree.contains(select.triggerElement, focus.record.element) ||
				tree.contains(select.popup.positionerElement, focus.record.element)),
	);
	// The field is in use while the popup is open or the select has the focus. Leaving it ends what was
	// being typed.
	watch(
		() => select.popup.open || hasFocus,
		(isInUse) => {
			if (isInUse) {
				select.selection.link.focus();
				return;
			}
			select.typeaheadFocusOut(false);
			// A press outside has already ended it.
			if (select.field?.state.focused) {
				select.triggerBlurred();
			}
		},
		{ lazy: true },
	);

	/** Closes the select. */
	export function close(): void {
		select.close(deps.platform.events.none());
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		select.popup.unmount();
	}
</script>

{@render children?.()}
