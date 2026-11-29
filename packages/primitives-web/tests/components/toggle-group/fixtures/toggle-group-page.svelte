<!-- A toggle group as a page renders it, for the axe checks: three toggles, the last disabled. -->
<script lang="ts">
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";

	let {
		value = [],
		multiple = false,
		disabled = false,
	}: { value?: string[]; multiple?: boolean; disabled?: boolean } = $props();
</script>

<ToggleGroup aria-label="Alignment" defaultValue={value} {multiple} {disabled}>
	<Toggle value="left">Left</Toggle>
	<Toggle value="center">Center</Toggle>
	<Toggle value="right" disabled>Right</Toggle>
</ToggleGroup>
