<!--
  The viewport suite's PreviewCard: one keyed trigger per `triggers` entry and a Viewport holding
  the `content` for the payload, which the demo can't hold. `direction` emulates a
  DirectionProvider; `css` goes into a `<style>` element.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type {
		PreviewCardPopupProps,
		PreviewCardPortalProps,
		PreviewCardPositionerProps,
		PreviewCardRootProps,
		PreviewCardViewportProps,
	} from "#lib/components/preview-card/preview-card-types.js";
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
		root?: Partial<PreviewCardRootProps>;
		triggers: ViewportTestTrigger[];
		portal?: Partial<PreviewCardPortalProps>;
		positioner?: Partial<PreviewCardPositionerProps>;
		popup?: Partial<PreviewCardPopupProps>;
		viewport?: Partial<PreviewCardViewportProps>;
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
	<PreviewCard.Root bind:open {...root}>
		{#snippet children({ payload })}
			{#each triggers as trigger, index (trigger.key ?? index)}
				<PreviewCard.Trigger
					href="#"
					delay={0}
					id={trigger.id}
					payload={trigger.payload}
					data-testid={trigger.testId}
					style={trigger.style}>{trigger.text}</PreviewCard.Trigger
				>
			{/each}
			<PreviewCard.Portal {...portal}>
				<PreviewCard.Positioner {...positioner}>
					<PreviewCard.Popup {...popup}>
						<PreviewCard.Viewport {...viewport}>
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
						</PreviewCard.Viewport>
					</PreviewCard.Popup>
				</PreviewCard.Positioner>
			</PreviewCard.Portal>
		{/snippet}
	</PreviewCard.Root>
</div>
