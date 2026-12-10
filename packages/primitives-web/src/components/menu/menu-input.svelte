<!--
  @component
  A search field that filters the menu items. Requires the menu to be wrapped in
  `Menu.FilterProvider`. Renders an `<input>` element.
-->
<script module lang="ts">
	// A `form` that names no element takes the input out of any surrounding form: the query is UI
	// state, never submitted, and Enter never submits that form.
	const NO_FORM_ID = "sohedra-filter-input-no-form";
	// Safari ignores `autocomplete="off"` for contacts AutoFill; a "search" name is the one signal
	// it respects.
	const AFTER = { name: "search", form: NO_FORM_ID };
</script>

<script lang="ts">
	import { partId, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import type {
		CompositionEventHandler,
		FocusEventHandler,
		FormEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { isRefocusingOwner, refocusOwner } from "../../foundation/filter/index.js";
	import {
		activeElement,
		attachmentProps,
		attachRef,
		closest,
		isHTMLElement,
		isVirtualPointerEvent,
		ownerDocument,
		Part,
		userAgent,
	} from "../../foundation/kernel/index.js";
	import type { MenuInputProps } from "./menu-filter-types.js";
	import {
		highlightedItemId,
		routeMenuFilterKey,
		useMenuFilterPart,
	} from "./menu-filter.svelte.js";

	// 1. Props
	let { id, disabled = false, ref = $bindable(null), ...rest }: MenuInputProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const { menu, filter } = useMenuFilterPart("Input");

	// 4. Own wiring
	// Input method text isn't committed until its composition ends, so filtering waits for it.
	let composingValue: string | null = $state(null);
	let composing = false;
	let arrowKeyPressed = false;
	const activeItemId = $derived(highlightedItemId(menu));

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
		routeMenuFilterKey(menu, filter, event);
	};
	const onmouseenter: MouseEventHandler<HTMLInputElement> = (event) => {
		filter.modality.pointer();
		// The input takes focus so typing filters at once.
		if (menu.popup.open) {
			refocusOwner(event.currentTarget);
		}
	};
	const onpointerdown: PointerEventHandler<HTMLInputElement> = (event) => {
		filter.modality.pointer();
		filter.pressed(isVirtualPointerEvent(event));
	};
	const onfocus: FocusEventHandler<HTMLInputElement> = (event) => {
		const from = event.relatedTarget;
		filter.inputFocused(
			from !== null && menu.collection.elements.includes(from as Element),
			isRefocusingOwner(),
		);
	};
	// An arrow that steps off the list back to the input only removes `aria-activedescendant`,
	// which Safari VoiceOver doesn't follow; focus passing through the dialog moves its cursor.
	watch.pre(
		() => activeItemId,
		(itemId, previous) => {
			const pressed = arrowKeyPressed;
			arrowKeyPressed = false;
			const input = filter.inputElement;
			if (
				!userAgent.engine.webkit ||
				!pressed ||
				previous == null ||
				itemId != null ||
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
	// The input registers while it is in the document; one that mounts focused counts as focused,
	// and one removed or mounted unfocused as blurred, since a removed input may not fire `blur`.
	const own = attachmentProps(
		attachRef<HTMLElement>(
			(element) => {
				filter.setInputElement(element);
				if (element && activeElement(ownerDocument(element)) === element) {
					filter.inputFocused(false, true);
				} else {
					filter.inputBlurred();
				}
			},
			() => filter.inputElement as HTMLElement | null,
		),
	);
</script>

<Part
	tag="input"
	bind:ref
	state={filter.inputState}
	{...own}
	id={partId(id, sohedraId(uid))}
	type="text"
	disabled={menu.disabled || disabled}
	aria-activedescendant={activeItemId}
	role="searchbox"
	inputmode="search"
	autocomplete="off"
	spellcheck="false"
	autocorrect="off"
	autocapitalize="none"
	aria-controls={filter.listId || undefined}
	value={composingValue ?? filter.query.shown}
	{oncompositionstart}
	{oncompositionend}
	{oninput}
	{onkeydown}
	{onpointerdown}
	{onmouseenter}
	{onfocus}
	onblur={filter.inputBlurred}
	user={rest}
	after={AFTER}
/>
