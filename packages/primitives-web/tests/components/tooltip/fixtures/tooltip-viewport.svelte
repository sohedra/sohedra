<!--
  The viewport suite's Tooltip: one keyed trigger per `triggers` entry and a Viewport holding the
  `content` for the payload, which the demo can't hold. `direction` emulates a DirectionProvider;
  `css` goes into a `<style>` element.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type {
		TooltipPopupProps,
		TooltipPortalProps,
		TooltipPositionerProps,
		TooltipRootProps,
		TooltipViewportProps,
	} from "#lib/components/tooltip/tooltip-types.js";
	import { DirectionContext } from "#lib/foundation/kernel/index.js";
	import { DirectionStore } from "#lib/foundation/kernel/kernel-direction.js";

	import type {
		ViewportTestContent,
		ViewportTestTrigger,
	} from "../../../conformance/conformance-viewport.js";

	let {
		open = $bindable(),
		root = {},
		triggers,
		portal = {},
		positioner = {},
		popup = {},
		viewport = {},
		content,
		direction,
		css,
	}: {
		open?: boolean;
		root?: Partial<TooltipRootProps>;
		triggers: ViewportTestTrigger[];
		portal?: Partial<TooltipPortalProps>;
		positioner?: Partial<TooltipPositionerProps>;
		popup?: Partial<TooltipPopupProps>;
		viewport?: Partial<TooltipViewportProps>;
		content: ViewportTestContent;
		direction?: "ltr" | "rtl";
		css?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	if (direction) {
		DirectionContext.set(new DirectionStore(() => direction ?? "ltr"));
	}

	/** A `<style>` element holding `css`, which the attachment adds and removes. */
	function styleSheet(text: string | undefined): Attachment<HTMLElement> {
		return (node) => {
			if (!text) {
				return;
			}
			const style = document.createElement("style");
			style.textContent = text;
			node.prepend(style);
			return () => style.remove();
		};
	}
</script>

<div {@attach styleSheet(css)}>
	<Tooltip.Root bind:open {...root}>
		{#snippet children({ payload })}
			{#each triggers as trigger, index (trigger.key ?? index)}
				<Tooltip.Trigger
					delay={0}
					id={trigger.id}
					payload={trigger.payload}
					data-testid={trigger.testId}
					style={trigger.style}>{trigger.text}</Tooltip.Trigger
				>
			{/each}
			<Tooltip.Portal {...portal}>
				<Tooltip.Positioner {...positioner}>
					<Tooltip.Popup {...popup}>
						<Tooltip.Viewport {...viewport}>
							{#if content === "content"}
								<div data-testid="content">Content</div>
							{:else if content === "images"}
								{#if payload === "first"}
									<img data-testid="payload-image-1" src="about:blank" alt="Preview 1" />
								{/if}
								{#if payload === "second"}
									<img data-testid="payload-image-2" src="about:blank" alt="Preview 2" />
								{/if}
							{:else if content === "numbered"}
								<div data-testid="content">Content {payload as number}</div>
							{:else}
								Content {String(payload)}
							{/if}
						</Tooltip.Viewport>
					</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		{/snippet}
	</Tooltip.Root>
</div>
