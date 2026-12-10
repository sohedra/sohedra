<!-- A combobox (`items` a and b, and `rootProps`) with an InputGroup (`data-testid="group"`, 10px padding) holding, by `content`: a `<span data-testid="pad">`, the Input and a Trigger ("Open");… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		content,
		rootProps = {},
		field,
	}: {
		content: "trigger" | "chips" | "empty";
		rootProps?: Record<string, unknown>;
		field?: Record<string, unknown>;
	} = $props();
</script>

{#snippet combobox()}
	<Combobox.Root items={["a", "b"]} {...rootProps}>
		{#if content === "empty"}
			<Combobox.InputGroup />
		{:else}
			<Combobox.InputGroup data-testid="group" style="padding: 10px">
				{#if content === "trigger"}
					<span data-testid="pad">padding</span>
					<Combobox.Input />
					<Combobox.Trigger>Open</Combobox.Trigger>
				{:else}
					<Combobox.Chips>
						<Combobox.Chip data-testid="chip">a</Combobox.Chip>
						<Combobox.Input data-testid="input" />
					</Combobox.Chips>
				{/if}
			</Combobox.InputGroup>

			<Combobox.Portal>
				<Combobox.Positioner>
					<Combobox.Popup>
						<Combobox.List>
							<Combobox.Item value="a">a</Combobox.Item>
							<Combobox.Item value="b">b</Combobox.Item>
						</Combobox.List>
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		{/if}
	</Combobox.Root>
{/snippet}

{#if field}
	<Field.Root {...field}>{@render combobox()}</Field.Root>
{:else}
	{@render combobox()}
{/if}
