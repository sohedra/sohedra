<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		DirectionProvider,
		keepPage,
		Toggle,
		ToggleGroup,
		type ToggleGroupProps,
		Toolbar,
		type ToolbarButtonProps,
		type ToolbarGroupProps,
		type ToolbarInputProps,
		type ToolbarRootProps,
	} from "../../../../src/index.js";
	import AppTool from "./app-tool.svelte";

	let {
		log = [],
		undo = {},
		group = {},
		format = {},
		sides = {},
		left = {},
		size = {},
		hasSave = false,
		onsave,
		direction = "ltr",
		...toolbar
	}: Omit<ToolbarRootProps, "children"> & {
		/** The buttons and links pressed. */
		log?: string[];
		/**
		 * The props of the first button, the group of cut and copy, the groups of the toggles and of the field,
		 * the toggles, one of them, and the field.
		 */
		undo?: Pick<ToolbarButtonProps, "disabled" | "focusableWhenDisabled">;
		group?: Omit<ToolbarGroupProps, "children">;
		format?: Omit<ToolbarGroupProps, "children">;
		sides?: Omit<ToggleGroupProps, "children">;
		left?: { disabled?: boolean };
		size?: ToolbarInputProps;
		/** Whether there is one more button, before the others. */
		hasSave?: boolean;
		/** Called with that button once it is on the page. */
		onsave?: (element: LynxElement) => void;
		direction?: "ltr" | "rtl";
	} = $props();

	const says = (name: string) => () => void log.push(name);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<DirectionProvider {direction}>
		<Toolbar.Root data-testid="toolbar" class="toolbar" {...toolbar}>
			{#if hasSave}
				<AppTool name="save" ontap={says("save")} {@attach (element) => onsave?.(element)} />
			{/if}
			<AppTool name="undo" ontap={says("undo")} {...undo} />
			<Toolbar.Group data-testid="group" class="group" {...group}>
				<AppTool name="cut" ontap={says("cut")} />
				<AppTool name="copy" ontap={says("copy")} />
			</Toolbar.Group>
			<Toolbar.Separator data-testid="separator" class="line" />
			<Toolbar.Group {...format}>
				<ToggleGroup data-testid="sides" defaultValue={["left"]} {...sides}>
					<Toggle data-testid="left" value="left" {...left}><text>left</text></Toggle>
					<Toggle data-testid="right" value="right"><text>right</text></Toggle>
				</ToggleGroup>
			</Toolbar.Group>
			<Toolbar.Link data-testid="help" ontap={says("help")}><text>help</text></Toolbar.Link>
			<Toolbar.Group {...format}>
				<Toolbar.Input data-testid="size" defaultValue="12" {...size} />
			</Toolbar.Group>
		</Toolbar.Root>
	</DirectionProvider>
</scroll-view>

<style>
	:global {
		.toolbar,
		.group {
			display: flex;
			flex-direction: row;
		}
		.line {
			width: 1px;
			background-color: gray;
		}
	}
</style>
