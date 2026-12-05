<!--
  @component
  A container for the select items. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { SelectListState } from "./select-types.js";

	const STATE: SelectListState = {};
</script>

<script lang="ts">
	import type { UIEventHandler } from "svelte/elements";

	import {
		attachDisableScrollbarStyle,
		attachmentProps,
		attachRef,
		CSPContext,
		Part,
	} from "../../foundation/kernel/index.js";
	import { listboxProps } from "../../foundation/list/index.js";
	import { SelectPopupContext, SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.List");
	const popup = SelectPopupContext.get("Select.List");
	const csp = CSPContext.current();

	// 4. Own wiring
	const onscroll: UIEventHandler<HTMLElement> = (event) => popup.handleScroll(event.currentTarget);

	// The list scrolls instead of the popup while it is rendered (itself while aligned), and hides
	// its native scrollbar while scroll arrows show.
	const listbox = $derived(
		listboxProps({
			listId: select.listId,
			multiple: select.selection.multiple,
			readOnly: select.readOnly,
			scrolling: select.alignItemWithTriggerActive,
			hidesScrollbar: select.listHidesScrollbar,
		}),
	);
	const own = attachmentProps(
		attachRef<HTMLElement>(
			(element) => select.setListElement(element),
			() => select.listElement as HTMLElement | null,
		),
		attachDisableScrollbarStyle(csp),
	);
</script>

<Part tag="div" bind:ref state={STATE} {...listbox} {onscroll} {...own} user={rest} />
