<!-- Two Toast.Providers (toasts stay until closed), each with its own manager and viewport, and
one page button (`origin`): the page-wide F6 listeners of two viewports the demo can't show. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ToastList from "./toast-list.svelte";

	let {
		firstManager,
		secondManager,
		firstViewportProps = {},
		originAfter = false,
	}: {
		firstManager: Toast.Provider.Props["toastManager"];
		secondManager: Toast.Provider.Props["toastManager"];
		firstViewportProps?: Partial<Toast.Viewport.Props>;
		/** Renders the page button after both viewports instead of before them. */
		originAfter?: boolean;
	} = $props();
</script>

{#if !originAfter}<button type="button">origin</button>{/if}
<Toast.Provider toastManager={firstManager} timeout={0}>
	<Toast.Viewport data-testid="first-viewport" {...firstViewportProps}>
		<ToastList />
	</Toast.Viewport>
</Toast.Provider>
<Toast.Provider toastManager={secondManager} timeout={0}>
	<Toast.Viewport data-testid="second-viewport">
		<ToastList />
	</Toast.Viewport>
</Toast.Provider>
{#if originAfter}<button type="button">origin</button>{/if}
