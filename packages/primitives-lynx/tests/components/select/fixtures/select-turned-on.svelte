<script lang="ts">
	import type { SelectTriggerState } from "../../../../src/index.js";
	import SelectPage from "./select-page.svelte";

	let {
		disabled = true,
		seen = [],
		log = [],
	}: { disabled?: boolean; seen?: string[]; log?: string[] } = $props();

	let isOff: boolean | undefined;
	// The app looks at the trigger in the update that turns it on.
	$effect(() => {
		seen.push(`select ${disabled ? "off" : "on"}, trigger ${isOff ? "off" : "on"}`);
	});
	const look = (state: SelectTriggerState) => {
		isOff = state.disabled;
		return "";
	};
</script>

<SelectPage {log} {disabled} trigger={{ class: look }} />
