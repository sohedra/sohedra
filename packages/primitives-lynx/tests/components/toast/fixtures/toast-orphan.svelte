<script lang="ts">
	import type { Component } from "svelte";

	import { Toast } from "../../../../src/index.js";

	type PartName = Exclude<
		keyof typeof Toast,
		"createToastManager" | "useToastManager" | "Provider"
	>;

	let { part, isInProvider = false }: { part: PartName | "manager"; isInProvider?: boolean } =
		$props();

	const given = { toast: { id: "mail" } };
	// Boundary: a part takes other props than the next one, and a toast is all that one needs here.
	const Part = $derived(part === "manager" ? null : (Toast[part] as unknown as Component<object>));
	// svelte-ignore state_referenced_locally
	if (part === "manager") {
		Toast.useToastManager();
	}
</script>

{#if isInProvider}
	<Toast.Provider><Part {...given} /></Toast.Provider>
{:else}
	<Part {...given} />
{/if}
