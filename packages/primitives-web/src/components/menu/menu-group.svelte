<!--
  @component
  Groups related menu items with the corresponding label. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { MenuGroupState } from "@sohedra/primitives-core/menu";

	const STATE: MenuGroupState = {};
</script>

<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuGroupStore } from "@sohedra/primitives-core/menu";

	import { Part } from "../../foundation/kernel/index.js";
	import { MenuFilterGroupContext, MenuGroupContext, MenuRootContext } from "./menu-context.js";
	import type { MenuGroupProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuGroupProps = $props();

	const uid = $props.id();

	// 2. Store and context
	// The label the group is labelled by, claimed by Menu.GroupLabel inside it; in a filterable
	// menu, a group the query left no items in hides, its label included.
	const group = new MenuGroupStore({
		labelId: sohedraId(uid, "label"),
		filter: MenuRootContext.getOr(null)?.filter?.matches ?? null,
	});
	group.connect();
	MenuGroupContext.set(group.labelClaim);
	MenuFilterGroupContext.set(group);

	// 4. Own wiring
	const hidden = $derived(group.filterHidden || rest.hidden || undefined);
</script>

<Part
	tag="div"
	bind:ref
	state={STATE}
	role="group"
	aria-labelledby={group.labelClaim.current}
	user={rest}
	after={{ hidden }}
/>
