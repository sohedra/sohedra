<!--
  An Autocomplete that submits on an item click, in one of two form layouts: `input-only` puts only
  the Input inside the form (the hidden input renders after it, outside), `two-forms` puts the whole
  autocomplete in one form and an unrelated Input in another. The tree has no form around parts.
-->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";
	import { Input } from "#lib/components/input/index.js";

	let {
		layout,
		onSubmit,
		onOtherSubmit,
	}: {
		layout: "input-only" | "two-forms";
		onSubmit: (event: SubmitEvent) => void;
		onOtherSubmit?: (event: SubmitEvent) => void;
	} = $props();
</script>

{#snippet popup()}
	<Autocomplete.Portal>
		<Autocomplete.Positioner>
			<Autocomplete.Popup>
				<Autocomplete.List>
					<Autocomplete.Item value="alpha">alpha</Autocomplete.Item>
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
{/snippet}

{#if layout === "input-only"}
	<Autocomplete.Root items={["alpha"]} submitOnItemClick>
		<form onsubmit={onSubmit}>
			<Autocomplete.Input />
		</form>
		{@render popup()}
	</Autocomplete.Root>
{:else}
	<form onsubmit={onSubmit}>
		<Autocomplete.Root items={["alpha"]} submitOnItemClick>
			<Autocomplete.Input />
			{@render popup()}
		</Autocomplete.Root>
	</form>
	<form onsubmit={onOtherSubmit}>
		<Input aria-label="Unrelated input" />
	</form>
{/if}
