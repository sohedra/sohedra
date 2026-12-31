<!-- Triggers that are off and rendered as a toolbar's button and toggle. -->
<script lang="ts">
	import {
		keepPage,
		Popover,
		Toggle,
		ToggleGroup,
		type ToggleProps,
		Toolbar,
		type ToolbarButtonProps,
	} from "../../../../src/index.js";
	import AppTool from "./app-tool.svelte";

	let { focusableWhenDisabled }: { focusableWhenDisabled?: boolean } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Toolbar.Root>
		<AppTool name="one" />
		<Popover.Root>
			<Popover.Trigger disabled>
				{#snippet render({ props })}
					<AppTool {...props as ToolbarButtonProps} name="more" {focusableWhenDisabled} />
				{/snippet}
			</Popover.Trigger>
		</Popover.Root>
		<AppTool name="two" />
		<ToggleGroup>
			<Popover.Root>
				<Popover.Trigger disabled>
					{#snippet render({ props })}
						<Toggle {...props as ToggleProps} data-testid="pin" value="pin">
							<text>pin</text>
						</Toggle>
					{/snippet}
				</Popover.Trigger>
			</Popover.Root>
		</ToggleGroup>
	</Toolbar.Root>
</scroll-view>
