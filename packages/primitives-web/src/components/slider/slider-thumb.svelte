<!--
  @component
  The draggable part of the slider at the tip of the indicator. Renders a `<div>` element and a
  nested `<input type="range">`.
-->
<script lang="ts">
	import { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
	import { LabelableControlId } from "@sohedra/primitives-core/foundation/form";
	import { REASONS, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { valueToPercent } from "@sohedra/primitives-core/foundation/number";
	import {
		isCompositeKey,
		isSliderKey,
		type SliderThumbMetadata,
	} from "@sohedra/primitives-core/slider";
	import { BROWSER } from "esm-env";
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type {
		FormEventHandler,
		HTMLInputAttributes,
		KeyboardEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import {
		attachFieldInput,
		attachUserChanges,
		fieldValidationProps,
		isUserChangeEvent,
		onFormReset,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		contains,
		CspContext,
		DEFAULT_CSP,
		mergeProps,
		ownerWindow,
		Part,
		type Props,
		treeRoot,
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
	const csp = CspContext.getOr(DEFAULT_CSP);
	const field = slider.field;
	const range = $derived(slider.values.length > 1);
	// Only a single thumb names the labelable's control (a Field's label points at it).
	const controlId = new LabelableControlId(() => ({ id: undefined }), {
		labelable: slider.labelable,
		defaultId: defaultInputId,
	});
	controlId.connect();
	const inputId = $derived(range ? defaultInputId : controlId.value);
	// The thumb's place among the slider's thumbs, in document order.
	const item = new CollectionItem<WebTypes, SliderThumbMetadata>(
		() => ({ metadata: { inputId } }),
		{ collection: slider.thumbs },
	);

	// 3. Shared behaviours
	const disabled = $derived(Boolean(disabledProp) || slider.disabled);
	// Last in the input's merge chain: the field's descriptions and validity.
	const validation = fieldValidationProps(field, slider.labelable, {
		get disabled() {
			return disabled;
		},
	});
	const attachToField = attachFieldInput(field, () => slider.link);

	// 4. Own wiring
	// The `index` prop, else the thumb's place, guessed from render order until it registers: the
	// server and the first frame place a range's thumbs without `index`.
	const index = $derived(range ? (indexProp ?? item.index) : 0);
	const last = $derived(index === slider.values.length - 1);
	// The slider's state, disabled when the thumb is disabled on its own too.
	const thumbState: SliderThumbState = $derived({ ...slider.state, disabled });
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

	// The element, for measuring; whether a blur and focus restore the focus ring (they are
	// internal, and the user's handlers don't see them); and the thumb's own focus token.
	let element: HTMLElement | null = null;
	let restoringFocusVisible = false;
	const focusOwner = {};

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
		if (disabled) {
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
		attachCollectionItem(item, () => undefined),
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

	// A change the input announces is the store's already.
	const onchange: FormEventHandler<HTMLInputElement> = (event) => {
		if (isUserChangeEvent(event)) {
			return;
		}
		const input = event.currentTarget;
		slider.inputChange(input.valueAsNumber, index, REASONS.inputChange, event);
		// The input shows the thumb's value again: a canceled or ignored change is undone.
		flushSync();
		const value = String(untrack(() => thumbValue) ?? "");
		if (input.value !== value) {
			input.value = value;
		}
	};

	function onfocus(event: FocusEvent) {
		const wasRestoring = restoringFocusVisible;
		restoringFocusVisible = false;
		slider.thumbFocused(
			index,
			focusOwner,
			untrack(() => disabled),
		);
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
		slider.thumbBlurred(index, focusOwner, toAnotherThumb);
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

	/** The element a form focuses, holding the field's focused state while focused and enabled. */
	const attachFocus: Attachment<HTMLInputElement> = (input) => {
		const releaseElement = slider.link.attachElement(input);
		// Disabling or unmounting the focused input moves focus without a `blur`: it lets go then.
		watch(
			() => disabled,
			(isDisabled) => {
				if (treeRoot(input)?.activeElement === input) {
					slider.holdFocus(focusOwner, isDisabled);
				}
				return () => slider.releaseFocus(focusOwner);
			},
		);
		return releaseElement;
	};

	/**
	 * Keeps the input's value and default on the thumb's value, after the range attributes, and
	 * follows a native form reset.
	 */
	const attachValue: Attachment<HTMLInputElement> = (input) => {
		// The input's value and default follow the thumb's value.
		$effect.pre(() => {
			// The range attributes clamp and round the input's value: it is written again after them.
			void [slider.min, slider.max, slider.step];
			const value = String(thumbValue ?? "");
			if (input.value !== value) {
				input.value = value;
			}
			// The default follows the value, so the browser's own reset keeps it until the store
			// restores `defaultValue`.
			if (input.defaultValue !== value) {
				input.defaultValue = value;
			}
		});
		// A native form reset restores `defaultValue` without `onValueChange`.
		return onFormReset(input, slider.reset);
	};

	const inputAttachments = attachmentProps<HTMLInputElement>(
		attachInputRef,
		attachValue,
		attachUserChanges(
			() => slider.userChanges,
			() => slider.isMovedByUserChange(index),
			{
				count: () => slider.userCommits,
				moved: () => slider.isCommittedByUserChange(index),
			},
		),
		attachFocus,
		attachToField,
	);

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
				disabled,
				form: slider.form,
				id: inputId,
				max: slider.max,
				min: slider.min,
				name: slider.name,
				oninput: onchange,
				onchange,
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
			validation,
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
	state={thumbState}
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
