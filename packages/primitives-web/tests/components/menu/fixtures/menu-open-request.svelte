<!--
  Opens a handle's menu by a trigger id as it renders (`render`) or from its effect (`effect`): a
  request placed before or after the Root in the same update.
-->
<script lang="ts">
	import type { MenuHandle } from "#lib/components/menu/menu-types.js";

	let {
		handle,
		triggerId,
		when,
	}: { handle: MenuHandle<unknown>; triggerId: string; when: "render" | "effect" } = $props();

	// svelte-ignore state_referenced_locally
	if (when === "render") {
		handle.open(triggerId);
	}

	$effect(() => {
		if (when === "effect") {
			handle.open(triggerId);
		}
	});
</script>
