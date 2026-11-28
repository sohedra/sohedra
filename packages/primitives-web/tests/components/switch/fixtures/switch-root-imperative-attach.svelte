<!-- Interacts with the root imperatively from an attachment. -->
<script lang="ts">
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";
</script>

<SwitchRoot
	{@attach (element) => {
		element.focus();
		element.blur();
		element.click();
	}}
/>
