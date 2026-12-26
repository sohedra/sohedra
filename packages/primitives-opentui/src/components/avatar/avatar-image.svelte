<!--
  @component
  The image to be displayed in the avatar. Renders an `<image>` element.
-->
<script lang="ts">
	import { AvatarImageStore } from "@sohedra/primitives-core/avatar";
	import { untrack } from "svelte";

	import { Part, type Props, usePlatform } from "../../foundation/kernel/index.js";
	import { usePresenceExit } from "../../foundation/presence/index.js";
	import { AvatarRootContext } from "./avatar-context.js";
	import type { AvatarImageProps } from "./avatar-types.js";

	// 1. Props
	let {
		onLoadingStatusChange,
		keepMounted,
		source,
		ref = $bindable(null),
		...rest
	}: AvatarImageProps = $props();

	// 2. Store and context
	const image = new AvatarImageStore(
		// The element loads its picture itself, so it is mounted while it does.
		() => ({ keepMounted, onLoadingStatusChange, preload: false }),
		{
			root: AvatarRootContext.get("Avatar.Image"),
			scheduler: usePlatform().scheduler,
		},
	);
	image.connect();

	// 3. Shared behaviours
	usePresenceExit(image.presence);

	// 4. Own wiring
	// A new source starts a new load, and none is an error.
	$effect.pre(() => {
		const isPresent = Boolean(source);
		untrack(() => image.setSource(isPresent));
	});

	const own = $derived<Props>({
		onLoad: () => image.setStatus("loaded"),
		onError: () => image.setStatus("error"),
	});
</script>

{#if image.mounted}
	<Part
		tag="image"
		bind:ref
		state={image.state}
		{...own}
		user={rest}
		after={{ source }}
		hidden={!keepMounted && image.imageLoadingStatus !== "loaded"}
	/>
{/if}
