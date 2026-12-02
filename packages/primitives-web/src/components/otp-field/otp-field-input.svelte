<!--
  @component
  An individual OTP character input. Renders an `<input>` element.
-->
<script lang="ts">
	import { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
	import { warn, watch } from "@sohedra/primitives-core/foundation/kernel";
	import type { OTPFieldSlotUpdate } from "@sohedra/primitives-core/otp-field";
	import { BROWSER, DEV } from "esm-env";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type {
		ClipboardEventHandler,
		CompositionEventHandler,
		FocusEventHandler,
		FormEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
	} from "svelte/elements";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { attachLabelFallback } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		contains,
		Part,
		treeRoot,
		userAgent,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { otpFieldInputStateMapping } from "./otp-field-attributes.js";
	import { OTPFieldRootContext } from "./otp-field-context.js";
	import type { OTPFieldInputProps } from "./otp-field-types.js";

	// 1. Props
	let {
		"aria-label": ariaLabelProp,
		"aria-labelledby": ariaLabelledBy,
		ref = $bindable(null),
		...rest
	}: OTPFieldInputProps = $props();

	// 2. Store and context
	const otpField = OTPFieldRootContext.get("OTPField.Input");
	const entry = otpField.textEntry;
	// The slot's place among the field's slots: render order until it registers, then document order.
	const item = new CollectionItem<WebTypes>(() => ({ metadata: null }), {
		collection: otpField.slots,
	});

	// 3. Shared behaviours
	const attachLabelSource = attachLabelFallback(otpField.labels);

	// 4. Own wiring
	const index = $derived(item.index);
	const slotValue = $derived(otpField.value[index] ?? "");
	// The first slot ignores its own `aria-label`: the field's label names it.
	const ariaLabel = $derived(index === 0 ? undefined : (ariaLabelProp ?? undefined));
	const inputState = $derived(otpField.slotState(index));

	// The slot's token for the field's focused state.
	const owner = {};
	// Safari reports the text an input method composes through `input`, growing (`d`, `dd`, `ddd`):
	// it is only shown here, and entered once on `compositionend`.
	let composing: string | null = $state(null);

	/** The slot's index when an event arrives. */
	function slotIndex(): number {
		return untrack(() => index);
	}

	/** Applies what the store decided for the slot after a text event. */
	function update(input: HTMLInputElement, next: OTPFieldSlotUpdate) {
		if (next === "buffer") {
			composing = input.value;
			return;
		}
		const text = untrack(() => composing ?? slotValue);
		if (input.value !== text) {
			input.value = text;
		}
		if (next === "select") {
			input.select();
		}
	}

	// A press focuses and selects the slot itself, so it never leaves the caret inside it.
	const onmousedown: MouseEventHandler<HTMLInputElement> = (event) => {
		if (otpField.slotPress(slotIndex(), { prevented: event.defaultPrevented })) {
			event.preventDefault();
		}
	};

	const onfocus: FocusEventHandler<HTMLInputElement> = (event) => {
		if (otpField.slotFocusIn(owner, slotIndex(), { prevented: event.defaultPrevented })) {
			event.currentTarget.select();
		}
	};

	const onblur: FocusEventHandler<HTMLInputElement> = (event) => {
		otpField.slotFocusOut({
			prevented: event.defaultPrevented,
			insideRoot: contains(otpField.root as Element | null, event.relatedTarget as Element | null),
		});
	};

	const oncompositionstart: CompositionEventHandler<HTMLInputElement> = () => {
		// Some Android keyboards report all text as composing: Android enters it on `input`.
		// @workaround android-always-composing kind=browser-bug delete-when="Android keyboards end a composition per character"
		if (!userAgent.os.android) {
			composing = untrack(() => slotValue);
		}
	};

	const oncompositionend: CompositionEventHandler<HTMLInputElement> = (event) => {
		if (composing === null) {
			return;
		}
		composing = null;
		const input = event.currentTarget;
		update(input, entry.input(slotIndex(), input.value, event, { prevented: false }));
	};

	const oninput: FormEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		const source = { prevented: event.defaultPrevented, composing: composing !== null };
		update(input, entry.input(slotIndex(), input.value, event, source));
	};

	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		const handled = entry.keyDown(
			slotIndex(),
			{
				key: event.key,
				ctrlKey: event.ctrlKey,
				metaKey: event.metaKey,
				altKey: event.altKey,
				fullSelection: input.selectionStart === 0 && input.selectionEnd === input.value.length,
			},
			event,
			{ prevented: event.defaultPrevented, composing: composing !== null },
		);
		if (handled) {
			event.preventDefault();
			event.stopPropagation();
		}
	};

	const onpaste: ClipboardEventHandler<HTMLInputElement> = (event) => {
		// `null`: the clipboard could not be read.
		let pasted: string | null;
		try {
			pasted = event.clipboardData?.getData("text/plain") ?? "";
		} catch {
			pasted = null;
		}
		const next = entry.clipboardPaste(
			slotIndex(),
			pasted,
			event,
			{ prevented: event.defaultPrevented },
			() => event.preventDefault(),
		);
		if (next !== null) {
			update(event.currentTarget, next);
		}
	};

	/** Keeps the slot's text and its default, for a native form reset, on the store's character. */
	const attachValue: Attachment<HTMLInputElement> = (input) => {
		// The element's text and default follow the slot's character, or the text being composed.
		$effect.pre(() => {
			const text = composing ?? slotValue;
			if (input.value !== text) {
				input.value = text;
			}
			if (input.defaultValue !== text) {
				input.defaultValue = text;
			}
		});
	};

	/**
	 * The slot's share of the focused state. Disabling or unmounting a focused slot moves focus
	 * without a `blur`, so it lets go then; a slot focused before hydration claims it at mount.
	 */
	const attachFocus: Attachment<HTMLInputElement> = (input) => {
		// The focused slot holds the field's focused state while the field is enabled.
		watch(
			() => otpField.disabled,
			() => {
				if (treeRoot(input)?.activeElement === input) {
					otpField.setSlotFocused(owner, true);
				}
				return () => otpField.setSlotFocused(owner, false);
			},
		);
	};

	/** The first slot names the field: its native `<label>` labels the group and every slot. */
	const attachFirstSlot: Attachment<HTMLInputElement> = (input) => {
		attachLabelSource(input);
		if (DEV) {
			// Warns while the first slot is given an `aria-label` it ignores and has no label.
			$effect(() => {
				if (ariaLabelProp != null && !input.labels?.length) {
					warn(
						"<OTPField.Input> ignores `aria-label` on the first input. Use a `<label>` or `<Field.Label>` to label the OTP field.",
					);
				}
			});
		}
	};

	const attachments = attachmentProps<HTMLInputElement>(
		attachCollectionItem(item, () => undefined),
		attachValue,
		attachFocus,
	);
	const firstSlotAttachments = attachmentProps<HTMLInputElement>(attachFirstSlot);
	const firstSlot = $derived(index === 0 ? firstSlotAttachments : undefined);

	// The server renders the text; in the browser `attachValue` owns it.
	const serverValue = $derived(BROWSER ? undefined : { value: slotValue });
</script>

<Part
	tag="input"
	bind:ref
	state={inputState}
	attrs={otpFieldInputStateMapping}
	id={otpField.slotId(index)}
	{...serverValue}
	type={otpField.mask ? "password" : "text"}
	inputmode={otpField.inputMode as "numeric" | "text" | undefined}
	autocomplete={index === 0 ? (otpField.autoComplete as "one-time-code") : "off"}
	autocorrect="off"
	spellcheck="false"
	enterkeyhint={index === otpField.length - 1 ? "done" : "next"}
	maxlength={index === 0 ? otpField.length : undefined}
	tabindex={otpField.activeIndex === index ? 0 : -1}
	disabled={otpField.disabled}
	form={otpField.form}
	pattern={otpField.slotPattern}
	readonly={otpField.readOnly}
	required={otpField.required}
	aria-labelledby={ariaLabel == null ? (ariaLabelledBy ?? otpField.inputAriaLabelledBy) : undefined}
	aria-invalid={!otpField.disabled && otpField.field.invalid ? true : undefined}
	aria-label={ariaLabel}
	{onmousedown}
	{onfocus}
	{onblur}
	{oncompositionstart}
	{oncompositionend}
	{oninput}
	{onkeydown}
	{onpaste}
	{...attachments}
	{...firstSlot}
	user={rest}
/>
