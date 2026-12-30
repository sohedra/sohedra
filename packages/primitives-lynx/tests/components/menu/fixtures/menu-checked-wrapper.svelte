<!-- An open menu around a checkable item, or around the indicator in one, which `isOn` ticks. -->
<script lang="ts">
	import { Menu } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const isOn = $derived(stateProps["isOn"] === true);
	const place = $derived(stateProps["in"]);
</script>

<Menu.Root defaultOpen>
	<Menu.RadioGroup value={isOn ? "one" : "two"}>
		{#if place === "checkbox"}
			<Menu.CheckboxItem checked={isOn}>{@render part()}</Menu.CheckboxItem>
		{:else if place === "radio"}
			<Menu.RadioItem value="one">{@render part()}</Menu.RadioItem>
		{:else if place === "submenu"}
			<Menu.SubmenuRoot open={isOn}>{@render part()}</Menu.SubmenuRoot>
		{:else}
			{@render part()}
		{/if}
	</Menu.RadioGroup>
</Menu.Root>
