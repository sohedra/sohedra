<!--
  @component
  The Viewport part of every anchored popup: it shows the active trigger's content. Renders a `<box>`
  element; its state is the component's, built from its content store's.
-->
<script lang="ts" generics="State extends object">
	import type { Renderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import {
		type AnchoredViewportState,
		type PositionPopupView,
		ViewportContent,
	} from "@sohedra/primitives-core/foundation/position";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import { Part, type PartUserProps, type OpenTUITypes } from "../kernel/index.js";

	interface Props {
		/** The viewport's view of the popup: a component passes its store. */
		popup: PositionPopupView<OpenTUITypes>;
		/** The Viewport part's state, from its content store's: the component's store says. */
		state: (viewport: AnchoredViewportState) => State;
		ref?: OpenTUIElement | null | undefined;
		user: PartUserProps<State>;
	}

	let { popup: view, state, ref = $bindable(null), user }: Props = $props();

	// A part's store never changes while it is mounted.
	const popup = untrack(() => view);
	const content = new ViewportContent<OpenTUITypes>({ popup, measureTriggerOffset });
	content.connect();

	/** How far the centre of `to` lies from the centre of `from`, in cells. */
	function measureTriggerOffset(from: OpenTUIElement, to: OpenTUIElement) {
		// Boundary: triggers are boxes, laid out by the time the popup moves between them.
		const a = from.renderable as Renderable;
		const b = to.renderable as Renderable;
		return {
			horizontal: b.x + b.width / 2 - (a.x + a.width / 2),
			vertical: b.y + b.height / 2 - (a.y + a.height / 2),
		};
	}

	// Core hears that the content for the current trigger is shown, after each update that changes it.
	// With no transitions, the previous content is gone at once, but its direction stays.
	watch(
		[
			() => popup.open,
			() => popup.mounted,
			() => popup.activeTriggerElement,
			() => content.contentKey,
		],
		() => {
			const offset = content.incomingOffset;
			if (offset) {
				content.showPrevious(offset);
				content.clearPrevious();
			}
			content.settle();
		},
	);
</script>

{#snippet body({ state: shown }: { state: State })}
	{#key content.contentKey}{@render user.children?.({ state: shown })}{/key}
{/snippet}

<Part bind:ref state={state(content.state)} {user} {body} />
