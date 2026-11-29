<!-- An initially open parent dialog whose popup holds a handle-backed child dialog and its trigger. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	const child = Dialog.createHandle();
</script>

<Dialog.Root defaultOpen>
	<Dialog.Portal>
		<Dialog.Popup data-testid="parent">
			<Dialog.Trigger handle={child}>Open child</Dialog.Trigger>
			<Dialog.Root handle={child}>
				<Dialog.Portal>
					<Dialog.Popup data-testid="child">
						<Dialog.Close>Close child</Dialog.Close>
					</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
