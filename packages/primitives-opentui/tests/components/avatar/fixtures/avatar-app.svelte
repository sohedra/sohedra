<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		Avatar,
		type AvatarFallbackProps,
		type AvatarImageProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		image,
		fallback = {},
	}: {
		log?: string[];
		/** The props of the image, or none for an avatar without one. */
		image?: Partial<AvatarImageProps>;
		/** The props of the fallback, or `null` for an avatar without one. */
		fallback?: Partial<AvatarFallbackProps> | null;
	} = $props();

	let ref: OpenTUIElement | null = $state.raw(null);
	export const element = () => ref;
</script>

<Avatar.Root id="avatar" border borderStyle="rounded" width={12} height={5}>
	{#snippet children({ state })}
		{#if image}
			<Avatar.Image
				bind:ref
				id="image"
				width={6}
				height={2}
				onLoadingStatusChange={(status) => void log.push(status)}
				{...image}
			/>
		{/if}
		{#if fallback}
			<Avatar.Fallback id="fallback" {...fallback}>
				{#snippet children({ state: { imageLoadingStatus } })}
					<text>{imageLoadingStatus === "error" ? "AB!" : "AB"}</text>
				{/snippet}
			</Avatar.Fallback>
		{/if}
		<box id="status" position="absolute" top={3} width={10}
			><text>{state.imageLoadingStatus}</text></box
		>
	{/snippet}
</Avatar.Root>
