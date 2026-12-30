<script lang="ts">
	import type { Snippet } from "svelte";

	import {
		Button,
		Input,
		keepPage,
		Toast,
		type ToastManager,
		type ToastProviderProps,
		type ToastViewportProps,
	} from "../../../../src/index.js";
	import ToastCards, { type ToastCardsProps } from "./toast-cards.svelte";

	let {
		log = [],
		manager,
		hasNote = true,
		hasPopup = false,
		hasProvider = true,
		viewport = {},
		cards = {},
		extra,
		...provider
	}: {
		log?: string[];
		/** The app's manager, which its code reaches from anywhere. */
		manager?: ToastManager | undefined;
		hasNote?: boolean;
		/** Whether the page has a popover open beside the toasts. */
		hasPopup?: boolean;
		hasProvider?: boolean;
		viewport?: ToastViewportProps;
		cards?: ToastCardsProps;
		extra?: Snippet;
	} & ToastProviderProps = $props();
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#if hasProvider}
		<Toast.Provider {...provider} toastManager={manager}>
			<Button data-testid="send" ontap={() => void log.push("send")}><text>Send</text></Button>
			{#if hasNote}<Input data-testid="note" />{/if}
			{@render extra?.()}
			<Toast.Portal data-testid="portal">
				<Toast.Viewport data-testid="viewport" class="viewport" {...viewport}>
					<ToastCards {log} {hasPopup} {...cards} />
				</Toast.Viewport>
			</Toast.Portal>
		</Toast.Provider>
	{/if}
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.viewport {
			position: absolute;
			left: 16px;
			right: 16px;
			bottom: 24px;
		}
	}
</style>
