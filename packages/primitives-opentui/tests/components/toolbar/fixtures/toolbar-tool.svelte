<!-- The app's own tool: Toolbar.Button in a style of its own, dimmed while it is disabled. -->
<script lang="ts">
	import {
		Toolbar,
		type ToolbarButtonProps,
		type ToolbarButtonState,
	} from "../../../../src/index.js";

	let {
		name,
		onState,
		...rest
	}: Omit<ToolbarButtonProps, "children"> & {
		name: string;
		onState?: (state: ToolbarButtonState) => void;
	} = $props();

	function say(state: ToolbarButtonState): string {
		onState?.({ ...state });
		return state.disabled ? `(${name})` : name;
	}
</script>

<Toolbar.Button id={name} paddingX={1} flexShrink={0} {...rest}>
	{#snippet children({ state })}
		<text fg={state.disabled ? "gray" : "white"}>{say(state)}</text>
	{/snippet}
</Toolbar.Button>
