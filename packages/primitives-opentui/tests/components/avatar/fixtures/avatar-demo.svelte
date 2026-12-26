<!-- An avatar with an image and its fallback, whose load the test reports or watches. -->
<script lang="ts">
	import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";

	import { Avatar, type ImageLoadingStatus } from "../../../../src/index.js";

	let {
		source,
		keepMounted,
		delay,
		statuses = [],
		refs = [],
	}: {
		source?: OpenTUIElements["image"]["source"];
		keepMounted?: boolean;
		delay?: number;
		statuses?: ImageLoadingStatus[];
		refs?: (OpenTUIElement | null)[];
	} = $props();

	let ref: OpenTUIElement | null = $state.raw(null);
	// What the image's `bind:ref` takes.
	$effect(() => void refs.push(ref));
</script>

<Avatar.Root>
	<Avatar.Image
		bind:ref
		id="image"
		width={4}
		height={2}
		{source}
		{keepMounted}
		onLoadingStatusChange={(status) => statuses.push(status)}
	/>
	<Avatar.Fallback {delay}><text>AB</text></Avatar.Fallback>
</Avatar.Root>
