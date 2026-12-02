<!--
  A default-open `trap-focus` dialog without a trigger, whose popup holds a ScrollArea with nothing
  to scroll, between two outside buttons.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { ScrollArea } from "#lib/components/scroll-area/index.js";
</script>

<div>
	<button data-testid="outside-before">Outside before</button>
	<Dialog.Root defaultOpen modal="trap-focus">
		<Dialog.Portal>
			<Dialog.Popup>
				<ScrollArea.Root style="width: 200px; height: 200px">
					<ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%">
						<div style="width: 100px; height: 100px">Non-scrollable content</div>
					</ScrollArea.Viewport>
				</ScrollArea.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
	<button data-testid="outside-after">Outside after</button>
</div>
