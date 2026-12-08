<!--
  @component
  A search field that filters the select items. Requires the select to be wrapped in
  `Select.FilterProvider`. Renders an `<input>` element.
-->
<script module lang="ts">
	// A `form` that names no element takes the input out of any surrounding form: the query is UI
	// state, never submitted, and Enter never submits that form.
	const NO_FORM_ID = "sohedra-filter-input-no-form";
	// Safari ignores `autocomplete="off"` for contacts AutoFill; a "search" name is the one signal
	// it respects, decided when the input first gets focus.
	const AFTER = { name: "search", form: NO_FORM_ID };
</script>

<script lang="ts">
	import { sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import type {
		CompositionEventHandler,
		FocusEventHandler,
		FormEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
	} from "svelte/elements";

	import { isRefocusingOwner, refocusOwner } from "../../foundation/filter/index.js";
	import {
		activeElement,
		attachmentProps,
		attachRef,
		closest,
		isHTMLElement,
		ownerDocument,
		Part,
		userAgent,
	} from "../../foundation/kernel/index.js";
	import {
		highlightedItemId,
		useSelectFilterKeyDown,
		useSelectFilterPart,
	} from "./select-filter.svelte.js";
	import type { SelectInputProps } from "./select-types.js";

	// 1. Props
	let { id: idProp, disabled = false, ref = $bindable(null), ...rest }: SelectInputProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const { select, filter } = useSelectFilterPart("Input");

	// 3. Shared behaviours
	const routeKey = useSelectFilterKeyDown(select, filter);

	// 4. Own wiring
	// Input method text isn't committed until its composition ends, so filtering waits for it.
	let composingValue: string | null = $state(null);
	let composing = false;
	let arrowKeyPressed = false;
	const activeItemId = $derived(highlightedItemId(select));

	const commit = (event: Event & { currentTarget: HTMLInputElement }) => {
		const input = event.currentTarget;
		filter.edit(input.value, event);
		// A canceled or ignored edit leaves the query as it was: the element shows it again.
		if (input.value !== filter.query.shown) {
			input.value = filter.query.shown;
		}
	};
	const oncompositionstart: CompositionEventHandler<HTMLInputElement> = (event) => {
		// Some Android keyboards treat all typing as one composition.
		if (!userAgent.os.android) {
			composing = true;
			composingValue = event.currentTarget.value;
		}
	};
	const oncompositionend: CompositionEventHandler<HTMLInputElement> = (event) => {
		if (composing) {
			composing = false;
			composingValue = null;
			commit(event);
		}
	};
	const oninput: FormEventHandler<HTMLInputElement> = (event) => {
		if (composing) {
			composingValue = event.currentTarget.value;
		} else {
			commit(event);
		}
	};
	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		filter.modality.keyDown();
		arrowKeyPressed = event.key.startsWith("Arrow");
		routeKey(event, filter.query.shown !== "");
	};
	const onmouseenter: MouseEventHandler<HTMLInputElement> = (event) => {
		filter.modality.pointer();
		// The input takes focus so typing filters at once.
		if (select.popup.open) {
			refocusOwner(event.currentTarget);
		}
	};
	const onfocus: FocusEventHandler<HTMLInputElement> = (event) => {
		filter.modality.focused();
		// Focus returning from an item a screen reader focused means the user moved back to the
		// input: the highlight no longer shows where they are. A refocus keeps it.
		if (filter.autoHighlight === "always" || isRefocusingOwner()) {
			return;
		}
		const from = event.relatedTarget;
		if (from !== null && select.collection.elements.includes(from as Element)) {
			select.setActiveIndex(null);
		}
	};
	// An arrow that steps off the list back to the input only removes `aria-activedescendant`,
	// which Safari VoiceOver doesn't follow; focus passing through the dialog moves its cursor.
	watch.pre(
		() => activeItemId,
		(id, previous) => {
			const pressed = arrowKeyPressed;
			arrowKeyPressed = false;
			const input = filter.inputElement;
			if (
				!userAgent.engine.webkit ||
				!pressed ||
				previous == null ||
				id != null ||
				!isHTMLElement(input) ||
				activeElement(ownerDocument(input)) !== input
			) {
				return;
			}
			const dialog = closest(input.parentNode, '[role="dialog"]');
			if (isHTMLElement(dialog)) {
				dialog.focus({ preventScroll: true });
			}
			refocusOwner(input);
		},
		{ lazy: true },
	);
	const own = attachmentProps(
		attachRef<HTMLElement>(
			(element) => filter.setInputElement(element),
			() => filter.inputElement as HTMLElement | null,
		),
	);
</script>

<Part
	tag="input"
	bind:ref
	state={{ highlighted: filter.modality.highlighted }}
	{...own}
	id={idProp ?? sohedraId(uid)}
	type="text"
	disabled={select.disabled || disabled}
	aria-activedescendant={activeItemId}
	role="searchbox"
	inputmode="search"
	autocomplete="off"
	spellcheck="false"
	autocorrect="off"
	autocapitalize="none"
	aria-controls={filter.listId}
	value={composingValue ?? filter.query.shown}
	{oncompositionstart}
	{oncompositionend}
	{oninput}
	{onkeydown}
	onpointerdown={filter.modality.pointer}
	{onmouseenter}
	{onfocus}
	onblur={filter.modality.blurred}
	user={rest}
	after={AFTER}
/>
