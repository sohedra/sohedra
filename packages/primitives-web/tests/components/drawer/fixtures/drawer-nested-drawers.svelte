<!--
  The nested trees, all in an open non-modal parent drawer. "siblings": two nested side by side,
  100px ("first") and 60px ("second") tall, opened by `openFirst` and `openSecond`.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		variant,
		openFirst = false,
		openSecond = false,
	}: {
		openFirst?: boolean;
		openSecond?: boolean;
		variant:
			| "open-and-handle"
			| "dialog"
			| "alert-dialog"
			| "keep-mounted"
			| "animated"
			| "bordered"
			| "height"
			| "siblings";
	} = $props();

	const handle = Drawer.createHandle();
</script>

<Drawer.Root open modal={false}>
	<Drawer.Portal>
		<Drawer.Viewport>
			<Drawer.Popup
				data-testid="parent-popup"
				class={variant === "height" ? "animation-test-parent-popup" : undefined}
			>
				{#if variant === "height"}
					<div class="animation-test-parent-content"></div>
					<Drawer.Root modal={false}>
						<Drawer.Trigger>Open nested drawer</Drawer.Trigger>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup class="animation-test-child-popup" data-testid="child-popup">
									<div class="animation-test-child-content"></div>
									<Drawer.Close>Close nested drawer</Drawer.Close>
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{:else if variant === "siblings"}
					<Drawer.Root open={openFirst} modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup data-testid="first-popup" style="height: 100px">First</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
					<Drawer.Root open={openSecond} modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup data-testid="second-popup" style="height: 60px">Second</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{:else if variant === "open-and-handle"}
					<Drawer.Root open modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport><Drawer.Popup>Open child</Drawer.Popup></Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
					<Drawer.Root {handle} modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport><Drawer.Popup>Closed child</Drawer.Popup></Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{:else if variant === "dialog" || variant === "alert-dialog"}
					<Drawer.Root open modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup data-testid="child-popup">
									{#if variant === "dialog"}
										<Dialog.Root modal={false}>
											<Dialog.Trigger>Open dialog</Dialog.Trigger>
											<Dialog.Portal>
												<Dialog.Popup data-testid="dialog-popup">Dialog</Dialog.Popup>
											</Dialog.Portal>
										</Dialog.Root>
									{:else}
										<AlertDialog.Root>
											<AlertDialog.Trigger>Open alert dialog</AlertDialog.Trigger>
											<AlertDialog.Portal>
												<AlertDialog.Popup data-testid="dialog-popup">
													Alert dialog
													<AlertDialog.Close>Close alert dialog</AlertDialog.Close>
												</AlertDialog.Popup>
											</AlertDialog.Portal>
										</AlertDialog.Root>
									{/if}
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{:else if variant === "keep-mounted"}
					<Drawer.Root modal={false}>
						<Drawer.Trigger>Open nested drawer</Drawer.Trigger>
						<Drawer.Portal keepMounted>
							<Drawer.Viewport>
								<Drawer.Popup data-testid="child-popup">
									<Drawer.Close>Close nested drawer</Drawer.Close>
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{:else if variant === "animated"}
					<Drawer.Root defaultOpen modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup class="animation-test-child-popup" data-testid="child-popup">
									<Drawer.Close>Close nested drawer</Drawer.Close>
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{:else}
					<Drawer.Root open>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup
									data-testid="child-popup"
									style="height: 100px; border-top: 2px solid transparent; border-bottom: 2px solid transparent"
								>
									<div style="height: 10px">Child drawer</div>
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{/if}
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
