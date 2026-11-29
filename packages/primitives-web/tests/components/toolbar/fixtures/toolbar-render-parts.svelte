<!--
	A Toolbar.Button (`button` props) whose `render` snippet renders another component's trigger or
	control (`inner` props): the demo renders no other component. `empty` adds a plain
	Toolbar.Button after it.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import { Select } from "#lib/components/select/index.js";
	import { Switch } from "#lib/components/switch/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	interface Props {
		scenario: "switch" | "select" | "popover";
		button?: Record<string, unknown>;
		inner?: Record<string, unknown>;
		/** Props for the root of the rendered component (Select.Root, Popover.Root). */
		rootProps?: Record<string, unknown>;
		/** The Toolbar.Button's text (the original's children). */
		text?: string;
		/** A plain Toolbar.Button with the text "empty" after the rendered part. */
		empty?: boolean;
	}

	// Some parts type `id` as `string | undefined`, narrower than the render props' `id` (which
	// allows `null`): an open typing gap, so the spread drops the props' type here.
	const untyped = (props: object): object => props;

	let { scenario, button = {}, inner = {}, rootProps = {}, text, empty = false }: Props = $props();
</script>

<Toolbar.Root>
	{#if scenario === "switch"}
		<!-- The outer part sizes the empty switch for a real pointer. -->
		<Toolbar.Button style="display: inline-block; width: 24px; height: 16px" {...button}>
			{#snippet render({ props })}
				<Switch.Root {...untyped(props)} {...inner} />
			{/snippet}
		</Toolbar.Button>
	{:else if scenario === "select"}
		<Select.Root defaultValue="a" {...rootProps}>
			<Toolbar.Button {...button}>
				{#snippet render({ props })}
					<Select.Trigger {...untyped(props)} {...inner} />
				{/snippet}
			</Toolbar.Button>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup data-testid="popup">
						<Select.Item value="a" data-testid="item-a">a</Select.Item>
						<Select.Item value="b" data-testid="item-b">b</Select.Item>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	{:else if scenario === "popover"}
		<Popover.Root {...rootProps}>
			<Toolbar.Button {...button}>
				{#snippet render({ props })}
					<Popover.Trigger {...untyped(props)} {...inner} />
				{/snippet}
			</Toolbar.Button>
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup>Content</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{/if}
	{#if empty}
		<Toolbar.Button>empty</Toolbar.Button>
	{/if}
</Toolbar.Root>
