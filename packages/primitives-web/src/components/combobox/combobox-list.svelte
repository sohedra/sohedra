<!--
  @component
  A list container for the items. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import type { KeyboardEventHandler } from "svelte/elements";

	import {
		attachmentProps,
		attachRef,
		mergePropsN,
		Part,
		stopEvent,
	} from "../../foundation/kernel/index.js";
	import { useListNavigationPopup } from "../../foundation/list/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import { clickHighlightedItem } from "./combobox-input-keys.js";
	import type { ComboboxListProps } from "./combobox-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: ComboboxListProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.List");
	const insidePositioner = ComboboxPositionerContext.getOr(null) !== null;

	// 3. Shared behaviours
	// The list's keys move the highlight (the input keeps focus).
	const listNavigation = useListNavigationPopup(combobox);

	// 4. Own wiring
	// Enter on a highlighted item selects it.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		const activeIndex = combobox.activeIndex;
		if (!combobox.interactive || event.key !== "Enter" || activeIndex == null) {
			return;
		}
		stopEvent(event);
		clickHighlightedItem(combobox, activeIndex, event);
	};

	// The list, and without a Positioner (inline) the positioned element itself.
	const attachments = attachmentProps(
		attachRef<HTMLElement>(
			(element) => combobox.elements.setList(element),
			() => combobox.elements.list as HTMLElement | null,
		),
		attachRef<HTMLElement>(
			(element) => {
				if (!insidePositioner) {
					combobox.popup.setPositionerElement(element);
				}
			},
			() => combobox.popup.positionerElement as HTMLElement | null,
		),
	);

	// The list navigation's props, the list's own and its key share `onkeydown`, so they are
	// merged here, in this order.
	const own = $derived(mergePropsN([listNavigation.props, { onkeydown }, attachments]));
</script>

<Part
	tag="div"
	bind:ref
	state={combobox.listState}
	{...own}
	tabindex={-1}
	id={partId(id, sohedraId(uid))}
	role={combobox.grid ? "grid" : "listbox"}
	aria-multiselectable={combobox.mode === "multiple" ? "true" : undefined}
	aria-readonly={!combobox.grid && combobox.readOnly ? true : undefined}
	user={rest}
/>
