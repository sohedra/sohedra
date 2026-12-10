<!--
	@component
	An element placed before Drawer.Indent to render a background layer that can be styled based on
	whether any drawer is open. Renders a `<div>` element.
-->
<script lang="ts">
	import { drawerIndentState } from "@sohedra/primitives-core/drawer";

	import { Part } from "../../foundation/kernel/index.js";
	import { drawerIndentStateMapping } from "./drawer-attributes.js";
	import { DrawerProviderContext } from "./drawer-context.js";
	import type { DrawerIndentBackgroundProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerIndentBackgroundProps = $props();

	// 2. Store and context
	const provider = DrawerProviderContext.getOr(null);
</script>

<Part
	tag="div"
	bind:ref
	state={drawerIndentState(provider)}
	attrs={drawerIndentStateMapping}
	user={rest}
/>
