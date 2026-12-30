<!-- The app's own tab: Tabs.Tab in a style of its own, with a mark while it is active. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Tabs, type TabsTabProps, type TabsTabState } from "../../../../src/index.js";

	let {
		name,
		onState,
		extra,
		...rest
	}: Omit<TabsTabProps, "children"> & {
		name: string;
		onState?: (state: TabsTabState) => void;
		/** What the tab has beside its name. */
		extra?: Snippet;
	} = $props();

	let isOver = $state(false);

	function say(state: TabsTabState): string {
		onState?.({ ...state });
		return `${state.active ? "*" : " "}${name}`;
	}
</script>

<Tabs.Tab
	id={`tab ${name}`}
	flexDirection="row"
	paddingRight={1}
	backgroundColor={isOver ? "blue" : "black"}
	onMouseOver={() => (isOver = true)}
	onMouseOut={() => (isOver = false)}
	{...rest}
>
	{#snippet children({ state })}
		<text fg={state.disabled ? "gray" : "white"}>{say(state)}</text>
		{@render extra?.()}
	{/snippet}
</Tabs.Tab>
