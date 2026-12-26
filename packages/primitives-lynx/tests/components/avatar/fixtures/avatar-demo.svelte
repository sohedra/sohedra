<!-- An avatar with an image and its fallback, whose load the test reports or watches. -->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Avatar, type ImageLoadingStatus } from "../../../../src/index.js";

	let {
		src,
		keepMounted,
		delay,
		statuses = [],
		refs = [],
	}: {
		src?: string;
		keepMounted?: boolean;
		delay?: number;
		statuses?: ImageLoadingStatus[];
		refs?: (LynxElement | null)[];
	} = $props();

	let ref: LynxElement | null = $state.raw(null);
	// What the image's `bind:ref` takes.
	$effect(() => void refs.push(ref));
</script>

<Avatar.Root data-testid="root">
	<Avatar.Image
		bind:ref
		data-testid="image"
		class="picture"
		{src}
		{keepMounted}
		onLoadingStatusChange={(status) => statuses.push(status)}
	/>
	<Avatar.Fallback {delay} data-testid="fallback"><text>AB</text></Avatar.Fallback>
</Avatar.Root>
