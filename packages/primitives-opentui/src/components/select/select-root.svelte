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
	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { terminalListFocus } from "../../foundation/list/index.js";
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
		highlightItemOnHover,
		onItemHighlighted,
		children,
	}: SelectRootProps<Value, Multiple> = $props();

	const uid = $props.id();

	// 2. Store and context
	const deps = usePopupRootDeps(sohedraId(uid, "popup"));
	const select = new SelectStore<OpenTUITypes>(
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
			}) as SelectStoreProps<OpenTUITypes>,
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
			listFocus: terminalListFocus,
			filter: SelectFilterProviderContext.current(),
		},
	);
	select.connect();
	SelectRootContext.set(select);
	// The provider is this select's: a select nested inside it stays plain.
	SelectFilterProviderContext.set(null);

	// 3. Shared behaviours
	usePopupRoot(select.popup);

	// 4. Own wiring
	const { tree, focus } = deps.platform;
	/** What has focus of the trigger and the popup. */
	const focused = $derived.by(() => {
		const { element } = focus.record;
		const { triggerElement, popup } = select;
		const isInside =
			tree.contains(triggerElement, element) || tree.contains(popup.positionerElement, element);
		return isInside ? element : null;
	});
	// The field has focus while the trigger or the popup does, also once more after a press outside, which
	// ends it before focus is back on the trigger. Focus that leaves both ends what was being typed.
	watch(
		() => focused,
		(element) => {
			if (element) {
				select.selection.link.focus();
			} else {
				select.typeaheadFocusOut(false);
				// A close by Tab has already ended it.
				if (select.field.state.focused) {
					select.triggerBlurred();
				}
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
