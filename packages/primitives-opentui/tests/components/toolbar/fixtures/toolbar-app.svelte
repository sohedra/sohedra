<script lang="ts" module>
	import type { ToolbarButtonProps } from "../../../../src/index.js";

	/** A tool of the app: its name, which is its id too, and its part's props. */
	export interface AppTool {
		name: string;
		props?: Partial<ToolbarButtonProps>;
	}
</script>

<script lang="ts">
	import {
		Button,
		DirectionProvider,
		Toggle,
		ToggleGroup,
		type ToggleGroupProps,
		type ToggleProps,
		Toolbar,
		type ToolbarGroupProps,
		type ToolbarInputProps,
		type ToolbarLinkProps,
		type ToolbarRootProps,
		type ToolbarSeparatorProps,
		type TextDirection,
	} from "../../../../src/index.js";
	import Tool from "./toolbar-tool.svelte";

	let {
		log = [],
		root = {},
		tools = [{ name: "Undo" }, { name: "Redo" }],
		group = {},
		grouped = [{ name: "Bold" }],
		align = {},
		left = {},
		link = {},
		input = {},
		separator = {},
		direction,
		told = {},
	}: {
		log?: string[];
		root?: Partial<ToolbarRootProps>;
		tools?: AppTool[];
		group?: Partial<ToolbarGroupProps>;
		grouped?: AppTool[];
		align?: Partial<ToggleGroupProps>;
		/** The props of the first toggle in the group. */
		left?: Partial<ToggleProps>;
		link?: Partial<ToolbarLinkProps>;
		input?: Partial<ToolbarInputProps>;
		separator?: Partial<ToolbarSeparatorProps>;
		direction?: TextDirection;
		/** By part: each state it was given. */
		told?: Record<string, object[]>;
	} = $props();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
	const isVertical = $derived(root.orientation === "vertical");
</script>

{#snippet tool({ name, props }: AppTool)}
	<Tool
		{name}
		onPress={() => void log.push(name)}
		onState={(state) => void tell(`Button ${name}`, state)}
		{...props}
	/>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	<DirectionProvider {direction}>
		<Toolbar.Root id="toolbar" {...root}>
			{#snippet children({ state: rootState })}
				{#if tell("Root", rootState)}<text></text>{/if}
				{#each tools as item (item.name)}{@render tool(item)}{/each}
				<Toolbar.Group id="group" {...group}>
					{#snippet children({ state })}
						{#if tell("Group", state)}<text></text>{/if}
						{#each grouped as item (item.name)}{@render tool(item)}{/each}
					{/snippet}
				</Toolbar.Group>
				<Toolbar.Separator id="separator" {...separator}>
					{#snippet children({ state })}
						<text>{state.orientation === "vertical" ? "|" : "---"}</text>
					{/snippet}
				</Toolbar.Separator>
				<ToggleGroup
					id="align"
					orientation={isVertical ? "vertical" : "horizontal"}
					onValueChange={(value) => void log.push(`align:${value.join("+")}`)}
					{...align}
				>
					{#each ["Left", "Right"] as side (side)}
						<Toggle id={side} value={side} {...side === "Left" ? left : {}}>
							{#snippet children({ state })}
								<text>{state.pressed ? "*" : " "}{side}</text>
							{/snippet}
						</Toggle>
					{/each}
				</ToggleGroup>
				<Toolbar.Link id="Help" paddingX={1} onPress={() => void log.push("Help")} {...link}>
					{#snippet children({ state })}<text>Help{tell("Link", state)}</text>{/snippet}
				</Toolbar.Link>
				<Toolbar.Input id="Size" width={6} defaultValue="12" {...input} />
			{/snippet}
		</Toolbar.Root>
	</DirectionProvider>
	<Button id="after"><text>After</text></Button>
</box>
