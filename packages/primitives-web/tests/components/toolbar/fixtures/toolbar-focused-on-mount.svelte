<!--
	A Toolbar.Root whose Second button takes focus as it mounts: through `autofocus`, or from an effect
	of this component (`focus: "effect"`); `showSecond` mounts it later. A button before the toolbar is
	where Tab starts. The demo can't focus an item from an effect.
-->
<script lang="ts">
	import { Toolbar } from "#lib/components/toolbar/index.js";

	interface Props {
		focus?: "autofocus" | "effect";
		showSecond?: boolean;
	}

	let { focus = "autofocus", showSecond = true }: Props = $props();

	let second: HTMLButtonElement | null = $state(null);

	// Focuses Second once it is in the document, as an app's mount effect would.
	$effect(() => {
		if (focus === "effect") {
			second?.focus();
		}
	});
</script>

<!-- An explicit tab stop: WebKit leaves a plain button out of the Tab order. -->
<button type="button" tabindex="0">Before</button>
<Toolbar.Root>
	<Toolbar.Button>First</Toolbar.Button>
	{#if showSecond}
		<Toolbar.Button bind:ref={second} autofocus={focus === "autofocus"}>Second</Toolbar.Button>
	{/if}
</Toolbar.Root>
