<!--
	A Toolbar.Button (`button` props) whose `render` snippet renders another component's trigger or
	control (`inner` props): the demo renders no other component. `empty` adds a plain
	Toolbar.Button after it.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import { Select } from "#lib/components/select/index.js";
	import { Switch } from "#lib/components/switch/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	interface Props {
		scenario: "switch" | "menu" | "select" | "popover" | "dialog" | "alert-dialog";
		button?: Record<string, unknown>;
		inner?: Record<string, unknown>;
		/** Props for the root of the rendered component (Menu.Root, Select.Root, Dialog.Root…). */
		rootProps?: Record<string, unknown>;
		/** The Toolbar.Button's text (the original's children). */
		text?: string;
		/** A plain Toolbar.Button with the text "empty" after the rendered part. */
		empty?: boolean;
		/** Whether the dialog has a Backdrop and a Title. */
		titled?: boolean;
		/** Whether the dialog's Portal moves it into an element inside the toolbar. */
		portalInside?: boolean;
	}

	// Some parts type `id` as `string | undefined`, narrower than the render props' `id` (which
	// allows `null`): an open typing gap, so the spread drops the props' type here.
	const untyped = (props: object): object => props;

	let {
		scenario,
		button = {},
		inner = {},
		rootProps = {},
		text,
		empty = false,
		titled = true,
		portalInside = false,
	}: Props = $props();

	let inside: HTMLElement | null = $state(null);
</script>

<Toolbar.Root>
	{#if scenario === "switch"}
		<!-- The outer part sizes the empty switch for a real pointer. -->
		<Toolbar.Button style="display: inline-block; width: 24px; height: 16px" {...button}>
			{#snippet render({ props })}
				<Switch.Root {...untyped(props)} {...inner} />
			{/snippet}
		</Toolbar.Button>
	{:else if scenario === "menu"}
		<Menu.Root {...rootProps}>
			<Toolbar.Button {...button}>
				{#snippet render({ props })}
					<Menu.Trigger {...untyped(props)} {...inner}>Toggle</Menu.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item data-testid="item-1">1</Menu.Item>
						<Menu.Item data-testid="item-2">2</Menu.Item>
						<Menu.Item data-testid="item-3">3</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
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
	{:else if scenario === "dialog"}
		<Dialog.Root modal={false} {...rootProps}>
			<Toolbar.Button {...button}>
				{#snippet render({ props, children })}
					<Dialog.Trigger {...untyped(props)} {...inner}>{@render children?.()}</Dialog.Trigger>
				{/snippet}
				{text}
			</Toolbar.Button>
			<Dialog.Portal container={portalInside ? inside : undefined}>
				{#if titled}<Dialog.Backdrop />{/if}
				<Dialog.Popup>
					{#if titled}<Dialog.Title>title text</Dialog.Title>{/if}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{:else if scenario === "alert-dialog"}
		<AlertDialog.Root {...rootProps}>
			<Toolbar.Button {...button}>
				{#snippet render({ props, children })}
					<AlertDialog.Trigger {...untyped(props)} {...inner}
						>{@render children?.()}</AlertDialog.Trigger
					>
				{/snippet}
				{text}
			</Toolbar.Button>
			<AlertDialog.Portal>
				{#if titled}<AlertDialog.Backdrop />{/if}
				<AlertDialog.Popup>
					{#if titled}<AlertDialog.Title>title text</AlertDialog.Title>{/if}
				</AlertDialog.Popup>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	{/if}
	{#if empty}
		<Toolbar.Button>empty</Toolbar.Button>
	{/if}
	{#if portalInside}
		<div bind:this={inside}></div>
	{/if}
</Toolbar.Root>
