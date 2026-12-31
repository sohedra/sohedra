<script lang="ts" module>
	import type {
		ButtonProps,
		TooltipRootProps,
		TooltipTriggerProps,
	} from "../../../../src/index.js";

	/** A button of the app with a tooltip: what it says, and the props of its parts. */
	export interface AppTip {
		name: string;
		root?: Partial<TooltipRootProps<string>>;
		trigger?: Partial<TooltipTriggerProps<string>>;
		button?: Partial<ButtonProps>;
	}
</script>

<script lang="ts">
	import {
		Button,
		Tooltip,
		type TooltipPositionerProps,
		type TooltipProviderProps,
		type TooltipRootActions,
	} from "../../../../src/index.js";

	let {
		log = [],
		open: givenOpen,
		keepsOpen = false,
		tips = [{ name: "Bold" }],
		provider,
		portal = {},
		positioner = {},
		mounted = true,
	}: {
		log?: string[];
		/** Whether the first tooltip is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the tooltip writes to `open`. */
		keepsOpen?: boolean;
		tips?: AppTip[];
		/** Puts the tooltips in a Provider, with these props. */
		provider?: Omit<TooltipProviderProps, "children">;
		portal?: { keepMounted?: boolean };
		positioner?: Partial<TooltipPositionerProps>;
		mounted?: boolean;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
	let actions: TooltipRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);

	/** What a tooltip calls as it opens and closes: it tells the log, then the app's own handler. */
	const told =
		({ name, root }: AppTip): TooltipRootProps<string>["onOpenChange"] =>
		(next, details) => {
			log.push(`${name}:${next}:${details.reason}`);
			root?.onOpenChange?.(next, details);
		};
</script>

{#snippet content(tip: AppTip)}
	<Tooltip.Trigger id={tip.name} payload={`${tip.name} text`} delay={0} {...tip.trigger}>
		{#snippet render({ props, state })}
			<Button {...props} {...tip.button} onPress={() => void log.push(tip.name)}>
				<text>{tip.name}{state.open ? "*" : ""}</text>
			</Button>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Portal {...portal}>
		<Tooltip.Positioner id={`positioner ${tip.name}`} {...positioner}>
			<Tooltip.Popup id={`tip ${tip.name}`} border borderStyle="rounded">
				<text>About {tip.name}</text>
			</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
{/snippet}

{#snippet toolbar()}
	<box flexDirection="row" gap={3}>
		{#each tips as tip, index (tip.name)}
			{#if index === 0}
				<Tooltip.Root
					bind:this={actions}
					bind:open={() => open, (next) => !keepsOpen && (open = next)}
					{...tip.root}
					onOpenChange={told(tip)}
				>
					{@render content(tip)}
				</Tooltip.Root>
			{:else}
				<Tooltip.Root {...tip.root} onOpenChange={told(tip)}>{@render content(tip)}</Tooltip.Root>
			{/if}
		{/each}
	</box>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before" marginBottom={4} onPress={() => void log.push("before")}>
		<text>Before</text>
	</Button>
	{#if mounted}
		{#if provider}
			<Tooltip.Provider {...provider}>{@render toolbar()}</Tooltip.Provider>
		{:else}
			{@render toolbar()}
		{/if}
	{/if}
	<Button id="after" marginTop={6} onPress={() => void log.push("after")}>
		<text>After</text>
	</Button>
</box>
