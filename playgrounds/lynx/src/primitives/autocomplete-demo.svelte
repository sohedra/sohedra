<script lang="ts">
	import { Autocomplete } from "@sohedra/primitives-lynx/autocomplete";

	const tags = [
		"accessibility",
		"bug",
		"component",
		"docs",
		"feature",
		"fix",
		"help wanted",
		"test",
	];
	let tag: string | undefined = $state("");
</script>

<text>Tag: {tag || "none"}</text>
<Autocomplete.Root items={tags} bind:value={() => tag, (next) => (tag = String(next ?? ""))}>
	<Autocomplete.Input placeholder="Type a tag" class="autocomplete-input" />
	<Autocomplete.Portal>
		<Autocomplete.Positioner sideOffset={6}>
			<Autocomplete.Popup class="autocomplete-popup">
				<Autocomplete.List>
					<Autocomplete.Collection>
						{#snippet children(name)}
							<Autocomplete.Item value={name} class="autocomplete-item">
								<text>{name}</text>
							</Autocomplete.Item>
						{/snippet}
					</Autocomplete.Collection>
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
</Autocomplete.Root>

<style>
	:global(.autocomplete-input) {
		margin-top: 12px;
		padding: 0 12px;
		height: 48px;
		border-radius: 8px;
		background-color: #f5f5f5;
		border: 1px solid #d4d4d4;
	}
	:global(.autocomplete-popup) {
		width: var(--anchor-width);
		padding: 6px 0;
		border-radius: 12px;
		background-color: #ffffff;
		border: 1px solid #d4d4d4;
	}
	:global(.autocomplete-popup.ui-empty) {
		display: none;
	}
	:global(.autocomplete-item) {
		padding: 12px 20px;
	}
</style>
