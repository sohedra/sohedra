<!-- A page, and toasts in a layer over it, by a manager that a test calls as the app would. -->
<script lang="ts">
	import {
		Button,
		Toast,
		type ToastProviderProps,
		type ToastRootProps,
		type ToastViewportProps,
	} from "../../../../src/index.js";
	import ToastAppList from "./toast-app-list.svelte";

	let {
		log = [],
		provider = {},
		viewport = {},
		toast = {},
		field = true,
		mounted = true,
		hasManager = true,
		pageHeight = "100%",
		covered = false,
	}: {
		log?: string[];
		provider?: Partial<ToastProviderProps>;
		viewport?: Partial<ToastViewportProps>;
		/** The props of each toast's Root. */
		toast?: Partial<ToastRootProps>;
		/** Whether the page has its second button. */
		field?: boolean;
		mounted?: boolean;
		/** Whether the provider is given the manager. */
		hasManager?: boolean;
		/** How far down the page goes: OpenTUI tells nothing of the mouse where no box is. */
		pageHeight?: number | "100%";
		/** Whether something lies over all, toasts too. */
		covered?: boolean;
	} = $props();

	export const manager = Toast.createToastManager<{ size: number }>();
	let list: ReturnType<typeof ToastAppList> | undefined = $state();
	/** The provider's own toasts, as `useToastManager` gives them. */
	export const own = () => list!.manager;
</script>

<box id="page" width="100%" height={pageHeight} alignItems="flex-start">
	{#if mounted}
		<Toast.Provider timeout={0} {...provider} toastManager={hasManager ? manager : undefined}>
			<Button id="first" onPress={() => void log.push("first")}><text>First</text></Button>
			{#if field}
				<Button id="second" onPress={() => void log.push("second")}><text>Second</text></Button>
			{/if}
			<Toast.Portal>
				<Toast.Viewport id="viewport" top={4} right={0} width={20} {...viewport}>
					{#snippet children({ state })}
						<text id="state" position="absolute" left={-10} visible={state.expanded}>expanded</text>
						<ToastAppList bind:this={list} {log} {toast} />
					{/snippet}
				</Toast.Viewport>
			</Toast.Portal>
		</Toast.Provider>
	{/if}
</box>
{#if covered}<box position="absolute" zIndex={9} width="100%" height="100%"></box>{/if}
