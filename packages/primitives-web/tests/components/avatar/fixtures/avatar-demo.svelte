<!--
  The canonical Avatar: a Root with an Image (`imageProps`) and a Fallback (`fallbackProps`), and
  buttons that hide the image, give it `showSrc` or clear its source. `pending` keeps a lazy
  image's request from starting: the avatar sits far below the viewport.
-->
<script lang="ts">
	import { Avatar } from "#lib/components/avatar/index.js";

	type DemoProps = {
		imageProps?: Record<string | symbol, unknown> | null;
		fallbackProps?: Record<string | symbol, unknown> | null;
		fallbackText?: string;
		/** The image's first source; with `showSrc`, the one "Show image" gives it. */
		initialSrc?: string | undefined;
		showSrc?: string | undefined;
		pending?: boolean;
	};

	let {
		imageProps = {},
		fallbackProps = {},
		fallbackText = "JD",
		initialSrc,
		showSrc,
		pending = false,
	}: DemoProps = $props();

	let shown = $state(true);
	// svelte-ignore state_referenced_locally
	let src: string | undefined = $state(initialSrc);
	const ownsSrc = $derived(initialSrc !== undefined || showSrc !== undefined);
</script>

<div style={pending ? "position: absolute; top: 100000px" : undefined}>
	<button type="button" onclick={() => (shown = false)}>Hide image</button>
	<button type="button" onclick={() => (src = showSrc)}>Show image</button>
	<button type="button" onclick={() => (src = undefined)}>Clear source</button>
	<Avatar.Root>
		{#if imageProps && shown}
			<Avatar.Image
				{...ownsSrc ? { src } : {}}
				{...pending ? { loading: "lazy" } : {}}
				{...imageProps}
			/>
		{/if}
		{#if fallbackProps}
			<Avatar.Fallback {...fallbackProps}>{fallbackText}</Avatar.Fallback>
		{/if}
	</Avatar.Root>
</div>
