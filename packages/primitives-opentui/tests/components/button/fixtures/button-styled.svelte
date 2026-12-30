<!-- The app's own button: Button in a border of its own, which says what the button's state is. -->
<script lang="ts">
	import { Button, type ButtonProps } from "../../../../src/index.js";

	let { label, ...rest }: Omit<ButtonProps, "children" | "render"> & { label: string } = $props();
</script>

<Button {...rest}>
	{#snippet render({ props, state, children })}
		<box
			{...props}
			border
			paddingX={1}
			alignSelf="flex-start"
			borderColor={state.disabled ? "gray" : "white"}
		>
			{@render children?.()}
		</box>
	{/snippet}
	{#snippet children({ state })}
		<text>{state.disabled ? `(${label})` : label}</text>
	{/snippet}
</Button>
