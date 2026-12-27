<!-- A drawer with another inside it, both opened from their triggers. -->
<script lang="ts">
	import { Drawer } from "../../../../src/index.js";
</script>

<Drawer.Root>
	<Drawer.Trigger data-testid="trigger"><text>Outer</text></Drawer.Trigger>
	<Drawer.Portal>
		<Drawer.Viewport>
			<Drawer.Popup data-testid="popup">
				<Drawer.Root>
					<Drawer.Trigger data-testid="inner-trigger"><text>Inner</text></Drawer.Trigger>
					<Drawer.Portal>
						<Drawer.Viewport>
							<Drawer.Popup data-testid="inner-popup">
								<Drawer.Close data-testid="inner-close"><text>Back</text></Drawer.Close>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
