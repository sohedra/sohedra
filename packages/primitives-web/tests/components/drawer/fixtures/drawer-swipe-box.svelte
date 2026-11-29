<!--
  The original's `SwipeBox` and its variants on Drawer's swipe hook (`useDrawerSwipe`): a
  `swipe-box` element with the hook's pointer handlers, swiped in `directions`, with the movement
  variables `--x`/`--y`. `style` is its inline style (the original spreads its drag styles under
  it; ours writes the drag onto the element itself). `onProgress`, `onRelease` and
  `onSwipeStart` are the hook's; `withReset` adds a "Reset" button calling its `reset`.
-->
<script lang="ts">
	import {
		type SwipeDirection,
		SwipeInteraction as SwipeDismissStore,
	} from "@sohedra/primitives-core/foundation/gesture";

	import {
		type DrawerSwipeProgressDetails,
		type DrawerSwipeRelease,
		useDrawerSwipe,
	} from "#lib/components/drawer/drawer-swipe.js";

	let {
		directions = ["down"],
		style,
		withReset = false,
		onProgress,
		onRelease,
		onSwipeStart,
	}: {
		directions?: SwipeDirection[];
		style?: string;
		withReset?: boolean;
		onProgress?: (progress: number, details: DrawerSwipeProgressDetails | undefined) => void;
		onRelease?: (release: DrawerSwipeRelease) => boolean | void;
		onSwipeStart?: (event: PointerEvent | TouchEvent) => void;
	} = $props();

	let element: HTMLElement | null = $state.raw(null);

	const swipe = useDrawerSwipe(new SwipeDismissStore(), {
		enabled: true,
		get directions() {
			return directions;
		},
		get element() {
			return element;
		},
		movementCssVars: { x: "--x", y: "--y" },
		get onProgress() {
			return onProgress;
		},
		get onRelease() {
			return onRelease;
		},
		get onSwipeStart() {
			return onSwipeStart;
		},
	});
</script>

{#if withReset}
	<button type="button" onclick={() => swipe.reset()}>Reset</button>
{/if}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	data-testid="swipe-box"
	{style}
	{@attach (node) => {
		element = node;
	}}
	onpointerdown={swipe.start}
	onpointermove={swipe.move}
	onpointerup={swipe.end}
	onpointercancel={swipe.end}
></div>
