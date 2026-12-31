<script lang="ts" module>
	export interface OwnedState {
		open?: boolean;
		value?: string | null;
		inputValue?: string;
	}
	export interface OwnedComboboxApi {
		set?: (next: OwnedState) => void;
	}
</script>

<script lang="ts">
	import { Combobox, keepPage } from "../../../../src/index.js";
	import { CITIES } from "./app-combobox.svelte";

	let { api = {} }: { api?: OwnedComboboxApi } = $props();

	let open = $state(false);
	let value: string | null = $state(null);
	let inputValue = $state("");
	$effect(() => {
		api.set = (next) => {
			open = next.open ?? open;
			value = next.value === undefined ? value : next.value;
			inputValue = next.inputValue ?? inputValue;
		};
	});
	const told = $derived([
		open ? "open" : "closed",
		value === null ? "no value" : JSON.stringify(value),
		inputValue === "" ? "no text" : JSON.stringify(inputValue),
	]);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<text data-testid="state">{told.join(", ")}</text>
	<Combobox.Root items={CITIES} bind:open bind:value bind:inputValue>
		<Combobox.Input data-testid="input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup data-testid="popup">
					<Combobox.List>
						<Combobox.Collection>
							{#snippet children(city: string)}
								<Combobox.Item class="item" value={city} data-testid={city}>
									<text>{city}</text>
								</Combobox.Item>
							{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</scroll-view>
