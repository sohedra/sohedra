<!--
  @component
  A wrapper for the app content that is indented while a drawer within the provider is open. Renders a `<view>` element.
-->
<script lang="ts">
	import { drawerIndentState } from "@sohedra/primitives-core/drawer";

	import { Part } from "../../foundation/kernel/index.js";
	import { drawerIndentStateMapping } from "./drawer-attributes.js";
	import { DrawerProviderContext } from "./drawer-context.js";
	import type { DrawerIndentProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerIndentProps = $props();

	// 2. Store and context
	const provider = DrawerProviderContext.getOr(null);
</script>

<Part bind:ref state={drawerIndentState(provider)} attrs={drawerIndentStateMapping} user={rest} />
