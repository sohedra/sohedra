<script lang="ts">
	import { Combobox, Dialog, keepPage } from "../../../../src/index.js";
	import { CITIES } from "./app-combobox.svelte";

	let isOpen = $state(false);
	let city: string | null = $state(null);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Dialog.Root bind:open={isOpen}>
		<Dialog.Trigger data-testid="open"><text>{city ?? "Pick a city"}</text></Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="dialog">
				<Combobox.Root
					inline
					items={CITIES}
					bind:open={isOpen}
					value={city}
					onValueChange={(value) => (city = value)}
				>
					<Combobox.Input data-testid="input" />
					<Combobox.List>
						<Combobox.Collection>
							{#snippet children(name: string)}
								<Combobox.Item class="item" value={name} data-testid={name}>
									<text>{name}</text>
								</Combobox.Item>
							{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</scroll-view>
