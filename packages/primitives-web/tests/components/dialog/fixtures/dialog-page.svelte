<!-- A dialog as a page renders it, for the axe checks: trigger, backdrop, viewport, popup with a
  title, description and close button, a field inside, and an optional nested dialog. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { modal = true, nested = false }: { modal?: boolean | "trap-focus"; nested?: boolean } =
		$props();
</script>

<main>
	<h1>Account</h1>
	<p>Page content behind the dialog.</p>
	<Dialog.Root {modal}>
		<Dialog.Trigger>Edit profile</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Viewport>
				<Dialog.Popup>
					<Dialog.Title>Edit profile</Dialog.Title>
					<Dialog.Description>Changes are saved when you close.</Dialog.Description>
					<label>Name <input /></label>
					{#if nested}
						<Dialog.Root>
							<Dialog.Trigger>Confirm</Dialog.Trigger>
							<Dialog.Portal>
								<Dialog.Popup>
									<Dialog.Title>Are you sure?</Dialog.Title>
									<Dialog.Close>Yes</Dialog.Close>
								</Dialog.Popup>
							</Dialog.Portal>
						</Dialog.Root>
					{/if}
					<Dialog.Close>Close</Dialog.Close>
				</Dialog.Popup>
			</Dialog.Viewport>
		</Dialog.Portal>
	</Dialog.Root>
</main>
