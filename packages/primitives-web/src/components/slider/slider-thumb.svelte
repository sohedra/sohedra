<!--
  @component
  The draggable part of the slider at the tip of the indicator. Renders a `<div>` element and a
  nested `<input type="range">`.
-->
<script lang="ts">
	import { REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { valueToPercent } from "@sohedra/primitives-core/foundation/number";
	import { isCompositeKey, isSliderKey, SliderThumbStore } from "@sohedra/primitives-core/slider";
	import { BROWSER } from "esm-env";
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type {
		HTMLInputAttributes,
		KeyboardEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { attachFocusTarget, useFieldNativeInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		contains,
		CSPContext,
		mergeProps,
		ownerWindow,
		Part,
		type Props,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { SliderThumbDataAttributes, sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { thumbInputStyle, thumbStyle } from "./slider-styles.js";
	import { getMidpoint, measureInsetPosition } from "./slider-thumb-elements.js";
	import { prehydrationScriptTag } from "./slider-thumb-script.js";
	import type { SliderThumbProps, SliderThumbState } from "./slider-types.js";

	type InputFocusHandler = SliderThumbProps["onfocus"];

	// 1. Props
	let {
		id: idProp,
		index: indexProp,
		disabled: disabledProp,
		"aria-label": ariaLabelProp,
		"aria-labelledby": ariaLabelledBy,
		"aria-describedby": ariaDescribedBy,
		"aria-valuetext": ariaValueTextProp,
		getAriaLabel,
		getAriaValueText,
		tabindex,
		onfocus: onfocusProp,
		onblur: onblurProp,
		onkeydown: onkeydownProp,
		inputRef = $bindable(null),
		ref = $bindable(null),
		children,
		...rest
	}: SliderThumbProps = $props();

	const uid = $props.id();
	// The input's id in a range slider, and outside a labelable.
	const defaultInputId = `${sohedraId(uid)}-input`;

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Thumb");
	const csp = CSPContext.current();
	const thumb = new SliderThumbStore<WebTypes>(
		() => ({ disabled: disabledProp, index: indexProp }),
		{ slider, defaultInputId },
	);
	thumb.connect();
	const range = $derived(thumb.range);
	const inputId = $derived(thumb.inputId);

	// 3. Shared behaviours
	// The range input is the thumb's focus target and native input: it holds the field's focused
	// state with the thumb's own token, mirrors the thumb's value, announces the user's changes that
	// move it and takes a change from assistive technology or autofill.
	const attachFocus = attachFocusTarget(slider.link, thumb);
	const native = useFieldNativeInput(
		{
			field: slider.field,
			labelable: slider.labelable,
			link: slider.link,
			get disabled() {
				return thumb.disabled;
			},
			reset: slider.reset,
		},
		{
			value: () => {
				// The range attributes clamp and round the input's value: it is written again after them.
				void [slider.min, slider.max, slider.step];
				return String(thumbValue ?? "");
			},
			changes: slider.userChanges,
			index: () => index,
			set: (input, event) => {
				slider.inputChange(input.valueAsNumber, index, REASONS.inputChange, event);
				// The input shows the thumb's value again: a canceled or ignored change is undone.
				flushSync();
			},
		},
	);

	// 4. Own wiring
	const index = $derived(thumb.index);
	const last = $derived(index === slider.values.length - 1);
	const percent = $derived(valueToPercent(slider.values[index]!, slider.min, slider.max));
	const thumbValue = $derived(slider.values[index]);

	// An inset thumb's measured position: it changes as the layout does, so it is the thumb's own.
	let positionPercent: number | undefined = $state();

	const zIndex = $derived.by(() => {
		if (slider.active === index) {
			return range ? 2 : 1;
		}
		return range && slider.lastUsedThumbIndex === index ? 1 : undefined;
	});

	// The element, for measuring; and whether a blur and focus restore the focus ring (they are
	// internal, and the user's handlers don't see them).
	let element: HTMLElement | null = null;
	let restoringFocusVisible = false;

	function measure() {
		const control = slider.controlElement as HTMLElement | null;
		if (!control || !element) {
			return;
		}
		const position = measureInsetPosition(control, element, slider.vertical, percent);
		positionPercent = position;
		slider.setThumbPosition(index, position);
	}

	// A press on the thumb tells the control which thumb it drives; a disabled thumb leaves none.
	const onpointerdown: PointerEventHandler<HTMLDivElement> = (event) => {
		if (thumb.disabled) {
			return;
		}
		const midpoint = getMidpoint(event.currentTarget, slider.vertical);
		slider.drag.pressThumb(index, (slider.vertical ? event.clientY : event.clientX) - midpoint);
	};

	const attachThumb: Attachment<HTMLElement> = (node) => {
		element = node;
		// An inset thumb measures once the control is attached (a sibling attaches after it), and
		// again when its value moves or it becomes the first or the last thumb (a range lost one).
		$effect(() => {
			if (!slider.inset) {
				return;
			}
			// The value moves the thumb; becoming the first or the last thumb changes its inset.
			void [percent, index, last];
			untrack(measure);
			return webScheduler.microtask(measure);
		});
		// An inset thumb measures again when the control or the thumb resize.
		$effect(() => {
			const control = slider.controlElement as HTMLElement | null;
			const Observer = control ? ownerWindow(control).ResizeObserver : undefined;
			if (!slider.inset || !control || typeof Observer !== "function") {
				return;
			}
			const observer = new Observer(() => measure());
			observer.observe(control);
			observer.observe(node);
			return () => observer.disconnect();
		});
		return () => {
			if (element === node) {
				element = null;
			}
		};
	};
	const thumbAttachments = attachmentProps(
		attachCollectionItem(thumb.entry, () => undefined),
		attachThumb,
	);

	// The thumb's range input: the slider's ARIA, its value for forms and the user's changes that
	// move it, keyboard steps (which bring back the focus ring a pointer press left off), focus and
	// blur for the active thumb and the field, and changes from assistive technology or autofill.
	const ariaLabel = $derived(
		typeof getAriaLabel === "function" ? getAriaLabel(index) : ariaLabelProp,
	);
	// A render-time formatter, called tracked: it re-runs when state it reads changes.
	const ariaValueText = $derived(
		typeof getAriaValueText === "function"
			? getAriaValueText(slider.formatValue(thumbValue!), thumbValue!, index)
			: (ariaValueTextProp ?? slider.defaultAriaValueText(index)),
	);

	function onfocus(event: FocusEvent) {
		const wasRestoring = restoringFocusVisible;
		restoringFocusVisible = false;
		slider.thumbFocused(index, thumb);
		if (wasRestoring) {
			event.stopPropagation();
		}
	}

	function onblur(event: FocusEvent) {
		if (restoringFocusVisible) {
			event.stopPropagation();
			return;
		}
		// Focus moving to another thumb of the slider keeps the field focused and doesn't validate.
		const next = event.relatedTarget as Element | null;
		const toAnotherThumb = slider.thumbs.elements.some((thumb) => contains(thumb as Element, next));
		slider.thumbBlurred(index, thumb, toAnotherThumb);
	}

	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		if (event.defaultPrevented || !isSliderKey(event.key)) {
			return;
		}
		if (isCompositeKey(event.key)) {
			event.stopPropagation();
		}
		const next = slider.keyValue(index, event.key, event.shiftKey);
		if (next === null) {
			return;
		}
		const input = event.currentTarget;
		if (!input.matches(":focus-visible")) {
			// Shows the focus ring after a key, even when a pointer focused the thumb.
			restoringFocusVisible = true;
			input.blur();
			input.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
		}
		slider.inputChange(next, index, REASONS.keyboard, event);
		event.preventDefault();
	};

	/** The user's handlers don't see the blur and focus that restore the focus ring. */
	function forwardFocus(handler: () => InputFocusHandler) {
		return (event: FocusEvent & { currentTarget: HTMLInputElement }) => {
			if (!restoringFocusVisible) {
				handler()?.(event);
			}
		};
	}

	const attachInputRef = attachRef<HTMLInputElement>(
		(input) => (inputRef = input),
		() => inputRef,
	);

	const inputAttachments = {
		...attachmentProps<HTMLInputElement>(attachInputRef, attachFocus),
		...native.attachments,
	};

	const userHandlers = {
		onfocus: forwardFocus(() => onfocusProp),
		onblur: forwardFocus(() => onblurProp),
		onkeydown: (event: KeyboardEvent & { currentTarget: HTMLInputElement }) =>
			onkeydownProp?.(event),
	};

	const inputProps: HTMLInputAttributes = $derived(
		mergeProps(
			{
				"aria-label": ariaLabel ?? undefined,
				"aria-labelledby":
					ariaLabelledBy ?? (ariaLabel == null ? slider.ariaLabelledBy : undefined),
				"aria-describedby": ariaDescribedBy ?? undefined,
				"aria-orientation": slider.orientation,
				"aria-valuenow": thumbValue,
				"aria-valuetext": ariaValueText ?? undefined,
				disabled: thumb.disabled,
				form: slider.form,
				id: inputId,
				max: slider.max,
				min: slider.min,
				name: slider.name,
				oninput: native.onValueSet,
				onchange: native.onValueSet,
				onfocus,
				onblur,
				onkeydown,
				step: slider.step,
				style: thumbInputStyle(slider.vertical, slider.rtl),
				tabindex,
				type: "range",
				// The server renders the value; in the browser the attachment owns it.
				...(BROWSER ? undefined : { value: thumbValue ?? "" }),
			},
			native.after,
			userHandlers as Props,
		) as HTMLInputAttributes,
	);
	const indexAttribute = $derived({ [SliderThumbDataAttributes.index]: index });
</script>

<!--
  The children, then the input. The last inset thumb carries the server's script that places the
  thumbs before hydration (rendered last, so every thumb is in the document when it runs).
-->
{#snippet content({ state }: { state: SliderThumbState })}{@render children?.({
		state,
	})}<input
		{...inputProps}
		{...inputAttachments}
	/>{#if !BROWSER && slider.inset && slider.renderBeforeHydration && last}{@html prehydrationScriptTag(
			csp.nonce,
		)}{/if}{/snippet}

<Part
	tag="div"
	bind:ref
	state={thumb.state}
	attrs={sliderStateMapping}
	id={idProp ?? sohedraId(uid)}
	{...indexAttribute}
	{onpointerdown}
	style={thumbStyle({
		vertical: slider.vertical,
		rtl: slider.rtl,
		inset: slider.inset,
		percent,
		positionPercent,
		zIndex,
	})}
	{...thumbAttachments}
	user={rest}
	body={content}
/>
