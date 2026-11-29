<!--
	@component
	An element placed before Drawer.Indent to render a background layer that can be styled based on
	whether any drawer is open. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { DrawerIndentBackgroundState } from "@sohedra/primitives-core/drawer";

	/** The state of an IndentBackground outside any Drawer.Provider: never active. */
	const INACTIVE: DrawerIndentBackgroundState = { active: false };
</script>

<script lang="ts">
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
	state={provider?.indentState ?? INACTIVE}
	attrs={drawerIndentStateMapping}
	user={rest}
/>
