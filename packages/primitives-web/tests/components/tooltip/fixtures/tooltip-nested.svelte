<!--
  A tooltip whose trigger holds another tooltip, which the demo can't nest. Props pick the cases'
  variations: an outer area, a Provider, each trigger's props and element, no inner portal, and a
  button inside the outer trigger.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type {
		TooltipRootProps,
		TooltipTriggerProps,
		TooltipTriggerState,
	} from "#lib/components/tooltip/tooltip-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		providerDelay,
		rootProps = {},
		outerElement = "span",
		outerTriggerProps = {},
		outerArea = false,
		innerTriggerProps = {},
		innerElement = "button",
		innerPortal = true,
		after = false,
	}: {
		/** Wraps the tree in `<Tooltip.Provider delay={providerDelay}>` when set. */
		providerDelay?: number;
		rootProps?: Partial<TooltipRootProps>;
		/** `render={<span />}`, `render={<div />}` or `render={<span tabIndex={0} />}`. */
		outerElement?: "span" | "div" | "focusable-span";
		outerTriggerProps?: Partial<TooltipTriggerProps>;
		/** `<span data-testid="outer-area">Outer</span>` instead of the plain text. */
		outerArea?: boolean;
		innerTriggerProps?: Partial<TooltipTriggerProps>;
		/** The default `<button>`, or `render={<div />}`. */
		innerElement?: "button" | "div";
		innerPortal?: boolean;
		after?: boolean;
	} = $props();
</script>

{#snippet outerRender({ props, children }: RenderSnippetProps<TooltipTriggerState>)}
	{#if outerElement === "div"}
		<div {...props}>{@render children?.()}</div>
	{:else if outerElement === "focusable-span"}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<span tabindex="0" {...props}>{@render children?.()}</span>
	{:else}
		<span {...props}>{@render children?.()}</span>
	{/if}
{/snippet}

{#snippet innerDiv({ props, children }: RenderSnippetProps<TooltipTriggerState>)}
	<div {...props}>{@render children?.()}</div>
{/snippet}

{#snippet tree()}
	<Tooltip.Root {...rootProps}>
		<Tooltip.Trigger data-testid="outer-trigger" render={outerRender} {...outerTriggerProps}>
			{#if outerArea}<span data-testid="outer-area">Outer</span>{:else}Outer{/if}
			<Tooltip.Root>
				<Tooltip.Trigger
					data-testid="inner-trigger"
					render={innerElement === "div" ? innerDiv : undefined}
					{...innerTriggerProps}
				>
					Inner
				</Tooltip.Trigger>
				{#if innerPortal}
					<Tooltip.Portal>
						<Tooltip.Positioner>
							<Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				{/if}
			</Tooltip.Root>
			{#if after}<button data-testid="after">button</button>{/if}
		</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
{/snippet}

{#if providerDelay === undefined}
	{@render tree()}
{:else}
	<Tooltip.Provider delay={providerDelay}>
		{@render tree()}
	</Tooltip.Provider>
{/if}
