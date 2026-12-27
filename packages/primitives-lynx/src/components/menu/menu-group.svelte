<!--
  @component
  Groups related menu items with the corresponding label. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { MenuGroupState } from "@sohedra/primitives-core/menu";

	const STATE: MenuGroupState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { MenuGroupProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuGroupProps = $props();
</script>

<Part bind:ref state={STATE} user={rest} />
