<!--
  A kept-mounted Avatar.Image rendered through a render snippet whose `<img>` has its own source
  and class (the demo's image takes the part's element). With `dropAttachments`, the snippet
  spreads only the named props, as an image component that keeps its element to itself.
-->
<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";

	import { Avatar } from "#lib/components/avatar/index.js";

	type FixtureProps = {
		src: string;
		class?: string;
		dropAttachments?: boolean;
		onLoadingStatusChange?: (status: Avatar.Image.State["imageLoadingStatus"]) => void;
		/** Keeps the lazy image's request from starting (see avatar-demo.svelte). */
		pending?: boolean;
	};

	let {
		src,
		class: className = "",
		dropAttachments = false,
		onLoadingStatusChange,
		pending = false,
	}: FixtureProps = $props();

	function named(props: HTMLAttributes<HTMLElement>): HTMLAttributes<HTMLElement> {
		return dropAttachments ? Object.fromEntries(Object.entries(props)) : props;
	}
</script>

<div style={pending ? "position: absolute; top: 100000px" : undefined}>
	<Avatar.Root>
		<Avatar.Image keepMounted {onLoadingStatusChange}>
			{#snippet render({ props })}
				<img
					alt=""
					{...named(props)}
					class={className}
					data-testid="image"
					loading={pending ? "lazy" : undefined}
					{src}
				/>
			{/snippet}
		</Avatar.Image>
		<Avatar.Fallback>JD</Avatar.Fallback>
	</Avatar.Root>
</div>
