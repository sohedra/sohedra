<!--
  @component
  The image to be displayed in the avatar. Renders an `<image>` element.
-->
<script lang="ts">
	import { AvatarImageStore } from "@sohedra/primitives-core/avatar";
	import { untrack } from "svelte";

	import { lynxPlatform, Part, type Props } from "../../foundation/kernel/index.js";
	import { usePresenceExit } from "../../foundation/presence/index.js";
	import { AvatarImageClasses, avatarImageStateMapping } from "./avatar-attributes.js";
	import { AvatarRootContext } from "./avatar-context.js";
	import type { AvatarImageProps } from "./avatar-types.js";

	// 1. Props
	let {
		onLoadingStatusChange,
		keepMounted,
		src,
		ref = $bindable(null),
		...rest
	}: AvatarImageProps = $props();

	// 2. Store and context
	const image = new AvatarImageStore(
		// The element loads its picture itself, so it is mounted while it does.
		() => ({ keepMounted, onLoadingStatusChange, preload: false }),
		{
			root: AvatarRootContext.get("Avatar.Image"),
			scheduler: lynxPlatform.scheduler,
		},
	);
	image.connect();

	// 3. Shared behaviours
	// Unmounts the image once its exit animations finish, after it stopped being loaded.
	const exit = usePresenceExit(image.presence);

	// 4. Own wiring
	// A new source starts a new load, and none is an error.
	$effect.pre(() => {
		const isPresent = Boolean(src);
		untrack(() => image.setSource(isPresent));
	});

	const own = $derived<Props>({
		class: image.loading
			? AvatarImageClasses.loading
			: image.error
				? AvatarImageClasses.error
				: undefined,
		// Until it loads, the fallback names the avatar.
		"accessibility-elements-hidden": image.hidden,
		"accessibility-traits": "image",
		onload: () => image.setStatus("loaded"),
		onerror: () => image.setStatus("error"),
		...exit.props,
	});
</script>

<!-- An element of its own for each source: a late `load` of the one before is not this one's. -->
{#if image.mounted}
	{#key src}
		<Part
			tag="image"
			bind:ref
			state={image.state}
			attrs={avatarImageStateMapping}
			{...own}
			user={rest}
			after={{ src }}
		/>
	{/key}
{/if}
