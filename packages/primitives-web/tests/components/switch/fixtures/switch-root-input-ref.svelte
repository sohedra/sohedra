<!-- `bind:inputRef`, read back through `getInputRef()`. -->
<script lang="ts">
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let inputRef: HTMLInputElement | null = $state(null);

	export function getInputRef() {
		return inputRef;
	}
</script>

<SwitchRoot bind:inputRef />
