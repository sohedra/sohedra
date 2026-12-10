<!-- An autocomplete whose value is `bind:value` to the owner's state (`bound`), the owner's `value={state}` with an `onValueChange` that writes it (`callback`, the controlled pattern), or kept… -->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";

	let {
		bound = true,
		callback = false,
		initial = "",
		unset = false,
		rootProps = {},
	}: {
		bound?: boolean;
		callback?: boolean;
		initial?: string;
		unset?: boolean;
		rootProps?: Record<string, unknown>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value: string | number | readonly string[] | null | undefined = $state(
		unset ? undefined : initial,
	);
	const cities = ["Amsterdam", "Ankara", "Berlin", "Bern"];
</script>

<form data-testid="form">
	{#if callback}
		<Autocomplete.Root
			items={cities}
			{...rootProps}
			{value}
			onValueChange={(next: string) => (value = next)}
		>
			{@render parts()}
		</Autocomplete.Root>
	{:else if bound}
		<Autocomplete.Root items={cities} {...rootProps} bind:value>
			{@render parts()}
		</Autocomplete.Root>
	{:else}
		<Autocomplete.Root items={cities} {...rootProps}>
			{@render parts()}
		</Autocomplete.Root>
	{/if}
</form>
<output data-testid="value">{value}</output>
<button type="button" data-testid="set" onclick={() => (value = "Be")}>Set</button>

{#snippet parts()}
	<Autocomplete.Input data-testid="input" />
	<Autocomplete.Portal>
		<Autocomplete.Positioner>
			<Autocomplete.Popup>
				<Autocomplete.List>
					<Autocomplete.Collection>
						{#snippet children(city: string)}
							<Autocomplete.Item value={city}>{city}</Autocomplete.Item>
						{/snippet}
					</Autocomplete.Collection>
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
{/snippet}
