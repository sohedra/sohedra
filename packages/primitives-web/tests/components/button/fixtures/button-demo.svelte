<!--
  The canonical Button: a Button with every prop the test passes, rendered natively or, with `as`,
  as a link or a span whose own props (`elementProps`) are merged with the button's, inside an
  ancestor that logs clicks.
-->
<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";

	import { Button, type ButtonProps } from "#lib/components/button/index.js";
	import { mergeProps } from "#lib/foundation/kernel/index.js";

	let {
		as,
		elementProps = {},
		onAncestorClick,
		label = "",
		...buttonProps
	}: ButtonProps & {
		/** Renders the button as this element through the render snippet. */
		as?: "a" | "span" | undefined;
		/** The rendered element's own props, merged with the button's. */
		elementProps?: Record<string, unknown>;
		onAncestorClick?: (event: MouseEvent) => void;
		label?: string;
	} = $props();

	function merged(props: HTMLAttributes<HTMLElement>): HTMLAttributes<HTMLElement> {
		// Boundary: mergeProps takes and returns the kernel's untyped Props; both sides are attributes.
		return mergeProps(
			elementProps,
			props as Record<string, unknown>,
		) as HTMLAttributes<HTMLElement>;
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div onclick={onAncestorClick}>
	{#if as === "a"}
		<Button {...buttonProps}>
			{#snippet render({ props })}
				<a {...merged(props)}>{label}</a>
			{/snippet}
		</Button>
	{:else if as === "span"}
		<Button {...buttonProps}>
			{#snippet render({ props })}
				<span {...merged(props)}>{label}</span>
			{/snippet}
		</Button>
	{:else}
		<Button {...buttonProps}>{label}</Button>
	{/if}
</div>
