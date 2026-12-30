<script lang="ts">
	import { Dialog } from "../../../../src/index.js";

	let {
		told,
		disabled = false,
		defaultOpen = false,
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		/** Whether the Trigger and the Close are. */
		disabled?: boolean;
		defaultOpen?: boolean;
	} = $props();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<Dialog.Root {defaultOpen}>
	<Dialog.Trigger id="trigger" {disabled}>
		{#snippet children({ state })}<text>Open{tell("Trigger", state)}</text>{/snippet}
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Backdrop>
			{#snippet children({ state })}<text>{tell("Backdrop", state)}</text>{/snippet}
		</Dialog.Backdrop>
		<Dialog.Viewport>
			{#snippet render({ props, state, children })}
				<box {...props}>
					<text>{tell("Viewport", state)}</text>
					{@render children?.()}
				</box>
			{/snippet}
			<Dialog.Popup>
				{#snippet children({ state })}
					<text>{tell("Popup", state)}</text>
					<Dialog.Title>
						{#snippet children({ state: title })}<text>{tell("Title", title)}</text>{/snippet}
					</Dialog.Title>
					<Dialog.Description>
						{#snippet children({ state: words })}<text>{tell("Description", words)}</text>{/snippet}
					</Dialog.Description>
					<Dialog.Close {disabled}>
						{#snippet children({ state: close })}<text>Close{tell("Close", close)}</text>{/snippet}
					</Dialog.Close>
				{/snippet}
			</Dialog.Popup>
		</Dialog.Viewport>
	</Dialog.Portal>
</Dialog.Root>
