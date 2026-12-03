<!--
  @component
  A link that opens the preview card. Renders an `<a>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		PREVIEW_CARD_CLOSE_DELAY,
		PREVIEW_CARD_OPEN_DELAY,
	} from "@sohedra/primitives-core/preview-card";
	import type { FocusEventHandler, MouseEventHandler } from "svelte/elements";

	import { mergePropsN, Part } from "../../foundation/kernel/index.js";
	import { popupTriggerStateMapping, usePopupTrigger } from "../../foundation/popup/index.js";
	import { PreviewCardRootContext } from "./preview-card-context.js";
	import { measureInlinePoint } from "./preview-card-inline-rect.js";
	import type { PreviewCardTriggerProps } from "./preview-card-types.js";

	// 1. Props
	let {
		handle,
		payload,
		delay = PREVIEW_CARD_OPEN_DELAY,
		closeDelay = PREVIEW_CARD_CLOSE_DELAY,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: PreviewCardTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = PreviewCardRootContext.getOr(null);

	// 3. Shared behaviours
	// The trigger's card is its handle's while it has one, else its Root's.
	const trigger = usePopupTrigger(
		root,
		() => ({
			handle,
			id,
			disabled: false,
			data: { payload, closeDelay },
			hover: {
				openOnHover: true,
				delay,
				closeDelay,
				// A hover opening anchors to the hovered point of a wrapped link.
				openSource: (event, element) => ({
					inlinePoint: measureInlinePoint(element, event.clientX, event.clientY),
				}),
			},
			focusDelay: delay,
			// The Root's dismissal reaches the trigger while the card's interactions run.
			get dismissEnabled(): boolean {
				return card.interactionPropsActive;
			},
		}),
		{ part: "PreviewCard.Trigger", view: (store) => store.popup },
	);
	const card = $derived(trigger.popup);

	// 4. Own wiring
	// The pointer's point over a wrapped link, which the card keeps unless it is open from this
	// trigger; none after focus (a focus-opened card anchors to the whole trigger).
	const onmouseenter: MouseEventHandler<HTMLElement> = (event) => {
		card.trackInlinePoint(
			id,
			measureInlinePoint(event.currentTarget, event.clientX, event.clientY),
		);
	};
	const onmousemove = onmouseenter;
	const onfocusin: FocusEventHandler<HTMLElement> = () => card.clearInlinePoint();

	// The trigger's own handlers and the shared behaviour handle the same events, so they are
	// merged here, the trigger's own first; `Part` merges the user's props over them.
	const handlers = $derived(mergePropsN([trigger.props, { onfocusin, onmouseenter, onmousemove }]));
</script>

<Part
	tag="a"
	bind:ref
	state={card.triggerState(id)}
	attrs={popupTriggerStateMapping}
	{...handlers}
	{id}
	user={rest}
/>
