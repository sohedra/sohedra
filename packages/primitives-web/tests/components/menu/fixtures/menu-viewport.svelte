<!--
  The viewport suite's Menu: one keyed trigger per `triggers` entry and a Viewport holding the
  `content` for the payload, which the demo can't hold. `direction` is a DirectionProvider's;
  `css` goes into a `<style>` element.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuPopupProps,
		MenuPortalProps,
		MenuPositionerProps,
		MenuRootProps,
		MenuViewportProps,
	} from "#lib/components/menu/menu-types.js";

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
		root?: Partial<MenuRootProps>;
		triggers: ViewportTestTrigger[];
		portal?: Partial<MenuPortalProps>;
		positioner?: Partial<MenuPositionerProps>;
		popup?: Partial<MenuPopupProps>;
		viewport?: Partial<MenuViewportProps>;
		content: ViewportTestContent;
		direction?: "ltr" | "rtl";
		css?: string;
	} = $props();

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

<DirectionProvider direction={direction ?? "ltr"}>
	<div {@attach styleSheet(css)}>
		<Menu.Root bind:open {...root}>
			{#snippet children({ payload })}
				{#each triggers as trigger, index (trigger.key ?? index)}
					<Menu.Trigger
						id={trigger.id}
						payload={trigger.payload}
						data-testid={trigger.testId}
						style={trigger.style}
					>
						{trigger.text}
					</Menu.Trigger>
				{/each}
				<Menu.Portal {...portal}>
					<Menu.Positioner {...positioner}>
						<Menu.Popup {...popup}>
							<Menu.Viewport {...viewport}>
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
							</Menu.Viewport>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			{/snippet}
		</Menu.Root>
	</div>
</DirectionProvider>
