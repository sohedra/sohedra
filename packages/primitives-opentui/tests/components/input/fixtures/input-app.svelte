<!-- A page with a search field that is the app's own component, which it clears and focuses itself. -->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import type { InputProps } from "../../../../src/index.js";
	import InputSearch from "./input-search.svelte";

	let { log = [], search = {} }: { log?: string[]; search?: Partial<InputProps> } = $props();

	let query: InputProps["value"] = $state("a");
	let ref: OpenTUIElement | null = $state.raw(null);
	export const clear = () => {
		query = "";
		ref?.focus();
	};
</script>

<InputSearch
	bind:value={query}
	bind:ref
	onValueChange={(value, { reason }) => void log.push(`${value}:${reason}`)}
	{...search}
/>
<text id="query">{query}</text>
