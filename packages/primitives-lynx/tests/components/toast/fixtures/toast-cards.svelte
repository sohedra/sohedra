<script lang="ts" module>
	import type { ToastManagerAddOptions, ToastRootProps } from "../../../../src/index.js";

	export interface ToastCardsProps {
		root?: Partial<ToastRootProps>;
		/** Whether a card has a field to answer in, and the app's own button to send that. */
		hasReply?: boolean;
		/** Whether a card has a field that suggests whom to send it on to. */
		hasSearch?: boolean;
		hasContent?: boolean;
		/** Whether a card has a slider for how loud the app tells of it. */
		hasVolume?: boolean;
		/** Whether the cards take the toasts by their place, so that one shows another toast later. */
		isByPlace?: boolean;
	}
	export type ToastOptions = ToastManagerAddOptions<object>;
</script>

<script lang="ts">
	import {
		Autocomplete,
		Button,
		Input,
		Popover,
		Toast,
		type ToastObject,
	} from "../../../../src/index.js";
	import AppSlider from "../../slider/fixtures/app-slider.svelte";

	let {
		log = [],
		root = {},
		hasReply = false,
		hasSearch = false,
		hasContent = true,
		hasVolume = false,
		hasPopup = false,
		isByPlace = false,
	}: ToastCardsProps & { log?: string[]; hasPopup?: boolean } = $props();

	const manager = Toast.useToastManager();
</script>

{#snippet parts({ id }: ToastObject<object>)}
	<Toast.Title data-testid={`${id} title`} />
	<Toast.Description data-testid={`${id} description`} />
	{#if hasReply}
		<Input data-testid={`${id} reply`} />
		<Button data-testid={`${id} send`} ontap={() => void log.push(`${id} send`)}>
			<text>Send</text>
		</Button>
	{/if}
	{#if hasSearch}
		<Autocomplete.Root items={["Ada", "Grace"]} defaultValue="Ada">
			<Autocomplete.Input data-testid={`${id} search`} />
		</Autocomplete.Root>
	{/if}
	{#if hasVolume}<AppSlider {log} defaultValue={20} />{/if}
	<Toast.Action data-testid={`${id} action`} />
	<Toast.Close data-testid={`${id} close`}><text>×</text></Toast.Close>
{/snippet}

{#each manager.toasts as toast, index (isByPlace ? index : toast.id)}
	<Toast.Root class="card" data-testid={toast.id} {...root} {toast}>
		{#if hasContent}
			<Toast.Content data-testid={`${toast.id} content`}>{@render parts(toast)}</Toast.Content>
		{:else}
			{@render parts(toast)}
		{/if}
	</Toast.Root>
{/each}

{#if hasPopup}
	<Popover.Root defaultOpen onOpenChange={(open) => void log.push(`popover ${open}`)}>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup data-testid="popup"><text>Help</text></Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{/if}

<style>
	:global {
		.card {
			padding: 12px;
			background-color: #212529;
			transform: translate(var(--toast-swipe-movement-x), var(--toast-swipe-movement-y));
			transition:
				opacity 200ms,
				transform 200ms;
		}
		.card.ui-starting-style,
		.card.ui-ending-style {
			opacity: 0;
		}
	}
</style>
