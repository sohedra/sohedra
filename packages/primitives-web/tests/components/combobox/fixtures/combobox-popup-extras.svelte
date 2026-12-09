<!-- An open combobox (`defaultOpen`) with its Input inside the popup and one extra element there: text or a button moved to `document.body` (the `ReactDOM.createPortal`, `portalled-text`,… -->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Combobox } from "#lib/components/combobox/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	import IndexProbe from "./combobox-index-probe.svelte";

	let {
		extra,
		modal = false,
		withProbe = false,
	}: {
		extra: "portalled-text" | "portalled-button" | "popover" | "button";
		modal?: boolean;
		withProbe?: boolean;
	} = $props();

	// Moves the element into the body, outside the popup's DOM but inside its component tree.
	const toBody: Attachment<HTMLElement> = (node) => {
		node.ownerDocument.body.append(node);
		return () => node.remove();
	};
</script>

<Combobox.Root defaultOpen {modal}>
	<Combobox.Trigger>Open</Combobox.Trigger>
	{#if withProbe}<IndexProbe />{/if}
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.Input />
				{#if extra === "button"}<button type="button">Extra control</button>{/if}
				<Combobox.List>
					<Combobox.Item value="apple">Apple</Combobox.Item>
				</Combobox.List>
				{#if extra === "portalled-text"}
					<div {@attach toBody}>Portalled content</div>
				{:else if extra === "portalled-button"}
					<button type="button" {@attach toBody}>Portalled control</button>
				{:else if extra === "popover"}
					<Popover.Root>
						<Popover.Trigger>Open nested popover</Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner>
								<Popover.Popup>
									<button type="button">Nested focusable content</button>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				{/if}
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
