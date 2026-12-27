<!-- A drawer with another inside it, both opened from their triggers. -->
<script lang="ts">
	import { Drawer } from "../../../../src/index.js";
</script>

<Drawer.Root>
	<Drawer.Trigger id="trigger"><text>Outer</text></Drawer.Trigger>
	<Drawer.Portal>
		<Drawer.Viewport>
			<Drawer.Popup id="popup">
				{#snippet children({ state })}
					<text id="state">nested {state.nestedDrawerOpen}</text>
					<Drawer.Root>
						<Drawer.Trigger id="inner-trigger"><text>Inner</text></Drawer.Trigger>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup id="inner-popup">
									<Drawer.Close id="inner-close"><text>Back</text></Drawer.Close>
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{/snippet}
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
