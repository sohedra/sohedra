<!--
  The `AsyncDialogCombobox`: an open Dialog holding a form whose name input, Save button and
  combobox (apple, banana, cherry; its value the fixture's own state) are disabled until a
  timeout after mounting ends the loading.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let loading = $state(true);
	let value: string | null = $state(null);

	// timer: React's `useEffect` that ends the loading after a timeout.
	$effect(() => {
		const timeout = setTimeout(() => (loading = false), 0);
		return () => clearTimeout(timeout);
	});
</script>

<Dialog.Root open>
	<Dialog.Portal>
		<Dialog.Backdrop />
		<!-- Positioned, so it sits above the modal backdrop. -->
		<Dialog.Popup style="position: relative">
			<form>
				<label for="name">Name</label>
				<input id="name" disabled={loading} />

				<label for="fruit">Fruit</label>
				<Combobox.Root items={["apple", "banana", "cherry"]} bind:value disabled={loading}>
					<Combobox.Input id="fruit" placeholder="Select fruit..." />
					<Combobox.Trigger aria-label="Open" />
					<Combobox.Portal>
						<Combobox.Positioner>
							<Combobox.Popup>
								<Combobox.List>
									<Combobox.Collection>
										{#snippet children(item: string)}
											<Combobox.Item value={item}>{item}</Combobox.Item>
										{/snippet}
									</Combobox.Collection>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>

				<button type="button">Cancel</button>
				<button type="submit" disabled={loading}>Save</button>
			</form>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
