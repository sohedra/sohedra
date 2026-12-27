<!-- A drawer that its app keeps open. -->
<script lang="ts">
	import { Drawer } from "../../../../src/index.js";
</script>

<Drawer.Root bind:open={() => true, () => {}}>
	<Drawer.Portal>
		<Drawer.Viewport>
			<Drawer.Popup data-testid="popup"><text data-testid="title">Held</text></Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
