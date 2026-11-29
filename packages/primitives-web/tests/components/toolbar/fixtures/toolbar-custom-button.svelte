<!--
	The original's `<div onClick><Toolbar.Root><Toolbar.Button nativeButton={false}
	render={<span onClick onClickCapture />} onClick>Save</Toolbar.Button></Toolbar.Root></div>`:
	React merges the render element's handlers with the part's, here `mergeProps`.
-->
<script lang="ts">
	import { Toolbar } from "#lib/components/toolbar/index.js";

	import { mergeProps } from "../../../../src/foundation/kernel/index.js";

	interface Props {
		onAncestorClick: () => void;
		onRenderClick: () => void;
		onCaptureClick: () => void;
		onButtonClick: () => void;
	}

	// The render props are typed as attributes, not as `mergeProps` input.
	const merged = (props: object, handlers: object): object =>
		mergeProps(props as Record<string, unknown>, handlers as Record<string, unknown>);

	let { onAncestorClick, onRenderClick, onCaptureClick, onButtonClick }: Props = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div onclick={onAncestorClick}>
	<Toolbar.Root>
		<Toolbar.Button nativeButton={false} onclick={onButtonClick}>
			{#snippet render({ props, children })}
				<span {...merged(props, { onclick: onRenderClick, onclickcapture: onCaptureClick })}
					>{@render children?.()}</span
				>
			{/snippet}
			Save
		</Toolbar.Button>
	</Toolbar.Root>
</div>
