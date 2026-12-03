<!--
  @component
  A container for the select items. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { SelectListState } from "./select-types.js";

	const STATE: SelectListState = {};
	// The list scrolls instead of the popup while the selected item is aligned with the trigger.
	const SCROLLING_STYLE =
		"position: relative; max-height: 100%; overflow-x: hidden; overflow-y: auto";
</script>

<script lang="ts">
	import type { UIEventHandler } from "svelte/elements";

	import {
		attachmentProps,
		attachRef,
		CspContext,
		DEFAULT_CSP,
		Part,
	} from "../../foundation/kernel/index.js";
	import {
		attachDisableScrollbarStyle,
		DISABLE_SCROLLBAR_CLASS_NAME,
	} from "../../foundation/list/index.js";
	import { SelectPopupContext, SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.List");
	const popup = SelectPopupContext.get("Select.List");
	const csp = CspContext.getOr(DEFAULT_CSP);

	// 4. Own wiring
	const onscroll: UIEventHandler<HTMLElement> = (event) => popup.handleScroll(event.currentTarget);

	// The list scrolls instead of the popup while it is rendered, and hides its native scrollbar
	// while scroll arrows show.
	const own = attachmentProps(
		attachRef<HTMLElement>(
			(element) => select.setListElement(element),
			() => select.listElement as HTMLElement | null,
		),
		attachDisableScrollbarStyle(csp),
	);
</script>

<Part
	tag="div"
	bind:ref
	state={STATE}
	id={select.listId}
	role="listbox"
	aria-multiselectable={select.selection.multiple || undefined}
	aria-readonly={select.readOnly || undefined}
	{onscroll}
	style={select.alignItemWithTriggerActive ? SCROLLING_STYLE : undefined}
	class={select.hasScrollArrows && select.popup.openMethod !== "touch"
		? DISABLE_SCROLLBAR_CLASS_NAME
		: undefined}
	{...own}
	user={rest}
/>
