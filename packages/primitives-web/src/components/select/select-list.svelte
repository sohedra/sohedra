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

	import { useRenderedLabel } from "../../foundation/filter/index.js";
	import {
		attachDisableScrollbarStyle,
		attachmentProps,
		attachRef,
		CSPContext,
		Part,
	} from "../../foundation/kernel/index.js";
	import { listboxProps } from "../../foundation/list/index.js";
	import { SelectPopupContext, SelectRootContext } from "./select-context.js";
	import { highlightedItemId, useSelectFilterList } from "./select-filter.svelte.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.List");
	const popup = SelectPopupContext.get("Select.List");
	const csp = CSPContext.current();
	const filter = select.filter;

	// 3. Shared behaviours
	const filterList = filter && useSelectFilterList(select, filter);
	const renderedLabel = useRenderedLabel();

	// 4. Own wiring
	const onscroll: UIEventHandler<HTMLElement> = (event) => popup.handleScroll(event.currentTarget);

	// The list scrolls instead of the popup while it is rendered (itself while aligned), and hides
	// its native scrollbar while scroll arrows show.
	const listId = $derived(idProp ?? select.listId);
	const listbox = $derived(
		listboxProps({
			listId,
			multiple: select.selection.multiple,
			readOnly: select.readOnly,
			scrolling: select.alignItemWithTriggerActive,
			hidesScrollbar: select.listHidesScrollbar,
		}),
	);
	// In a filterable select the input controls the list by its id; the list is named by the
	// select's label, and points at the highlighted item while a screen reader focuses it.
	if (filter) {
		// Keeps the input's `aria-controls` on the list's id.
		$effect(() => {
			filter.setListId(listId);
			return () => filter.setListId(undefined);
		});
		// The list's scroll range changes with the items the query keeps.
		$effect(() => {
			// Re-runs as the rendered items change.
			void select.collection.elements;
			if (ref) {
				popup.handleScroll(ref);
			}
		});
	}
	const filterProps = $derived(
		filterList
			? {
					...filterList.props,
					...renderedLabel.props,
					"aria-labelledby": renderedLabel.labelled ? undefined : select.labelledBy,
					"aria-activedescendant": filterList.focused ? highlightedItemId(select) : undefined,
				}
			: undefined,
	);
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
	{...listbox}
	{onscroll}
	{...own}
	{...filterProps}
	user={rest}
/>
