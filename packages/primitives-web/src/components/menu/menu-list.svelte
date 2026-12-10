<!--
  @component
  Groups menu items so other content, such as a filter input, can share the popup. Renders a
  `<div>` element.
-->
<script module lang="ts">
	import type { MenuListState } from "@sohedra/primitives-core/menu";

	const STATE: MenuListState = {};
</script>

<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { useRenderedLabel } from "../../foundation/filter/index.js";
	import { mergePropsN, Part } from "../../foundation/kernel/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuListProps } from "./menu-filter-types.js";
	import { useMenuFilterList } from "./menu-filter.svelte.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: MenuListProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.List");
	const filter = menu.filter;
	const listId = $derived(partId(id, sohedraId(uid)));

	// 3. Shared behaviours
	const filterList = filter && useMenuFilterList(menu, filter);
	const renderedLabel = useRenderedLabel();

	// 4. Own wiring
	// The input controls the list by its id. A plain menu's trigger does, and the list takes the
	// popup's `menu` role and its focus on a pointer opening.
	if (filter) {
		// Gives the input the list's id while the list is mounted.
		$effect(() => {
			filter.setListId(listId);
			return () => filter.setListId(undefined);
		});
	} else {
		// Gives the menu the list's element and id while the list is mounted.
		$effect(() => {
			menu.setList(ref, listId);
			return () => menu.setList(null, undefined);
		});
	}
	// Labelled by the active trigger's rendered id unless the user labels it.
	const labelledBy = $derived.by(() => {
		if (rest["aria-labelledby"] != null || rest["aria-label"] || renderedLabel.labelled) {
			return rest["aria-labelledby"] ?? undefined;
		}
		const trigger = menu.popup.activeTriggerElement as HTMLElement | null;
		return trigger ? trigger.id || undefined : (menu.popup.activeTriggerId ?? undefined);
	});
	const own = $derived(mergePropsN([filterList?.props, renderedLabel.props]));
</script>

<Part
	tag="div"
	bind:ref
	state={STATE}
	{...own}
	id={listId}
	role="menu"
	tabindex={-1}
	aria-orientation={menu.orientation === "horizontal" ? "horizontal" : undefined}
	aria-labelledby={labelledBy}
	user={rest}
/>
