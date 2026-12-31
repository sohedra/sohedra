<!--
  @component
  A box over the whole screen below a modal popup: no press and no turn of the wheel reaches what is
  under it. It draws nothing. With a `cutout`, it is the four boxes around that element.
-->
<script lang="ts">
	import type { MouseEvent, Renderable } from "@opentui/core";
	import { useRenderer, useTerminal } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import { attachmentProps, type ElementAttachment, usePlatform } from "../kernel/index.js";

	let {
		attach,
		cutout = null,
		onMouseDown,
	}: {
		/** For a popup whose dismissal looks for a press on it. */
		attach?: ElementAttachment | undefined;
		/** What still takes the mouse: the menubar of an open menu. */
		cutout?: OpenTUIElement | null | undefined;
		/** Hears a press on it. */
		onMouseDown?: ((event: MouseEvent) => void) | undefined;
	} = $props();

	const terminal = useTerminal();
	const attachment = $derived(attach ? attachmentProps(attach) : undefined);
	/** Where the cutout is: OpenTUI tells of a new layout on its root alone. */
	let hole = $state.raw({ x: 0, y: 0, width: 0, height: 0 });
	const { root } = useRenderer();
	const { scheduler } = usePlatform();
	// The hole, kept in step with the cutout's place after each layout.
	$effect(() => {
		if (!cutout) return;
		// Boundary: an attached element is a box, which has its renderable.
		const box = cutout.renderable as Renderable;
		const measure = () => {
			const { x, y, width, height } = box;
			const isSame = x === hole.x && y === hole.y && width === hole.width && height === hole.height;
			if (!isSame) {
				hole = { x, y, width, height };
			}
		};
		untrack(measure);
		// Its boxes have their places once the frame that laid them out is drawn.
		const measureSoon = () => void scheduler.microtask(measure);
		root.on("layout-changed", measureSoon);
		return () => void root.off("layout-changed", measureSoon);
	});
	const boxes = $derived.by(() => {
		const { width, height } = terminal;
		const whole = { left: 0, top: 0, width, height };
		if (!cutout) return [whole];
		const [right, bottom] = [hole.x + hole.width, hole.y + hole.height];
		return [
			{ ...whole, height: hole.y },
			{ ...whole, top: bottom, height: height - bottom },
			{ left: 0, top: hole.y, width: hole.x, height: hole.height },
			{ left: right, top: hole.y, width: width - right, height: hole.height },
		].filter((box) => box.width > 0 && box.height > 0);
	});
</script>

{#each boxes as box, index (index)}
	<box position="absolute" {...box} {onMouseDown} {...attachment}></box>
{/each}
