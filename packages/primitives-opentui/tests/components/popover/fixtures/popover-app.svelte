<script lang="ts" module>
	import type { PopoverTriggerProps } from "../../../../src/index.js";

	/** A trigger of the app: what it says, which is its payload too, and its part's props. */
	export interface AppTrigger {
		name: string;
		props?: Partial<PopoverTriggerProps<string>>;
	}
</script>

<script lang="ts">
	import {
		Button,
		Input,
		Popover,
		type PopoverBackdropProps,
		type PopoverCloseProps,
		type PopoverPopupProps,
		type PopoverPositionerProps,
		type PopoverRootActions,
		type PopoverRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		open: givenOpen,
		keepsOpen = false,
		root = {},
		triggers = [{ name: "Account" }],
		portal = {},
		backdrop,
		positioner = {},
		popup = {},
		close: closing = {},
		controls = true,
		inner,
		innerTrigger = {},
		mounted = true,
	}: {
		log?: string[];
		/** Whether the popover is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the popover writes to `open`. */
		keepsOpen?: boolean;
		root?: Partial<PopoverRootProps<string>>;
		triggers?: AppTrigger[];
		portal?: { keepMounted?: boolean };
		backdrop?: Partial<PopoverBackdropProps>;
		positioner?: Partial<PopoverPositionerProps>;
		popup?: Partial<PopoverPopupProps>;
		/** The props of the Close part, or `null` for none. */
		close?: Partial<PopoverCloseProps> | null;
		/** Whether the popup has a button and a text field. */
		controls?: boolean;
		/** A popover in the popup, with these props of its Root. */
		inner?: Partial<PopoverRootProps> & { backdrop?: boolean };
		innerTrigger?: Partial<PopoverTriggerProps>;
		mounted?: boolean;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
	let actions: PopoverRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);

	const { backdrop: hasInnerBackdrop, ...innerRoot } = $derived(inner ?? {});
	/** What a popover calls as it opens and closes: it tells the log, then the app's own handler. */
	const told =
		(name: string, own: PopoverRootProps["onOpenChange"]): PopoverRootProps["onOpenChange"] =>
		(next, details) => {
			log.push(`${name}${next}:${details.reason}`);
			own?.(next, details);
		};
</script>

{#snippet popover()}
	<Popover.Root
		bind:this={actions}
		bind:open={() => open, (next) => !keepsOpen && (open = next)}
		{...root}
		onOpenChange={told("", root.onOpenChange)}
	>
		{#snippet children({ payload })}
			<box flexDirection="row" gap={1}>
				{#each triggers as { name, props } (name)}
					<Popover.Trigger id={`trigger ${name}`} payload={name} flexDirection="row" {...props}>
						{#snippet children({ state })}
							<text fg={state.disabled ? "gray" : "white"}>{name} {state.open ? "▲" : "▼"}</text>
						{/snippet}
					</Popover.Trigger>
				{/each}
			</box>
			<Popover.Portal {...portal}>
				{#if backdrop}<Popover.Backdrop id="backdrop" {...backdrop} />{/if}
				<Popover.Positioner id="positioner" align="start" {...positioner}>
					<Popover.Popup id="popup" border borderStyle="rounded" {...popup}>
						<Popover.Title><text>{payload ?? "Nobody"}</text></Popover.Title>
						{#if controls}
							<Button id="rename" onPress={() => void log.push("rename")}
								><text>Rename</text></Button
							>
							<Input id="name" width={10} />
						{/if}
						{#if inner}
							<Popover.Root {...innerRoot} onOpenChange={told("inner:", innerRoot.onOpenChange)}>
								<Popover.Trigger id="more" {...innerTrigger}><text>More</text></Popover.Trigger>
								<Popover.Portal>
									{#if hasInnerBackdrop}<Popover.Backdrop />{/if}
									<Popover.Positioner side="right" align="start">
										<Popover.Popup id="inner" border borderStyle="rounded">
											<Button id="deep"><text>Deep</text></Button>
										</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
						{/if}
						{#if closing}
							<Popover.Close id="close" {...closing}><text>Done</text></Popover.Close>
						{/if}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before" onPress={() => void log.push("before")}><text>Before</text></Button>
	{#if mounted}{@render popover()}{/if}
	<Button id="after" marginTop={12} onPress={() => void log.push("after")}
		><text>After</text></Button
	>
</box>
