<!--
  @component
  The password input. Renders an `<input>` element.

  It turns `autocomplete` off while revealed, so browsers don't save the password to autofill
  history.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { PasswordFieldInputStore } from "@sohedra/primitives-core/password-field";
	import { BROWSER } from "esm-env";
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { FullAutoFill } from "svelte/elements";
	import { on } from "svelte/events";

	import {
		FieldControlOwnerContext,
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		useFieldValueControl,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachPlacedStyle,
		attachRenderedId,
		CSPContext,
		HIDE_NATIVE_REVEAL_CLASS_NAME,
		HIDE_NATIVE_REVEAL_STYLE,
		isShadowRoot,
		ownerDocument,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { passwordFieldStateMapping } from "./password-field-attributes.js";
	import { PasswordFieldRootContext } from "./password-field-context.js";
	import type { PasswordFieldInputProps } from "./password-field-types.js";

	// 1. Props
	let {
		id,
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		autocomplete,
		ref = $bindable(null),
		...rest
	}: PasswordFieldInputProps = $props();

	// 2. Store and context
	const passwordField = PasswordFieldRootContext.get("PasswordField.Input");
	const input = new PasswordFieldInputStore<WebTypes, FullAutoFill>(
		() => ({
			id,
			name: name ?? undefined,
			defaultValue,
			onValueChange,
			autoComplete: autocomplete ?? undefined,
		}),
		{
			root: passwordField,
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			flush: flushSync,
		},
	);
	input.connect();
	// An Input rendered as this input's element is this input: it registers nothing itself.
	FieldControlOwnerContext.set(input.control);
	const csp = CSPContext.current();

	// 3. Shared behaviours
	const textControl = useFieldValueControl(input.control);

	// 4. Own wiring
	// The input attached last: a `render` snippet may replace it with a new one.
	let lastInput: HTMLInputElement | null = null;

	/**
	 * Makes the input follow the visibility, and its form's submit and reset reach the Root. Reads
	 * nothing reactive, so it runs once per input: switching the type again clears its undo history.
	 */
	const attachInput: Attachment<HTMLInputElement> = (element) => {
		// An input that replaces another one while revealed is created as text. Making it a password
		// once gives it the same classification as the first one, so browsers offer to save it.
		if (element !== lastInput && element.type !== "password") {
			const type = element.type;
			element.type = "password";
			element.type = type;
		}
		lastInput = element;
		untrack(() => input.attached());

		// The form is read when the event fires, so a late or changed form owner is followed.
		const onSubmit = (event: Event) => {
			if (event.target === element.form) {
				// Boundary: `on` types a shadow root's listener with `Event`; a form submits a
				// `SubmitEvent`.
				passwordField.formSubmit(event as SubmitEvent);
			}
		};
		const onReset = (event: Event) => {
			if (event.target === element.form) {
				passwordField.formReset(event);
			}
		};
		// Capture listeners run before a form's own handler can stop the event. `submit` and `reset`
		// don't leave a shadow root, so the input's shadow root is listened to as well.
		const root = element.getRootNode();
		const targets = isShadowRoot(root) ? [ownerDocument(element), root] : [ownerDocument(element)];
		const offs = targets.flatMap((target) => [
			on(target, "submit", onSubmit, { capture: true }),
			on(target, "reset", onReset, { capture: true }),
		]);
		return () => {
			for (const off of offs) {
				off();
			}
		};
	};

	const attachments = attachmentProps<HTMLInputElement>(
		attachInput,
		// An id the `render` snippet's element renders with is the one the toggle names.
		attachRenderedId((renderedId) =>
			renderedId ? passwordField.renderedInputId.claim({}, renderedId) : undefined,
		),
		attachPlacedStyle(csp, HIDE_NATIVE_REVEAL_STYLE),
	);

	// The server's copy of the style that hides the browser's own reveal button.
	const serverStyle = $derived(
		!BROWSER && !csp.disableStyleElements
			? {
					attrs: { nonce: csp.nonce, [HIDE_NATIVE_REVEAL_STYLE.attribute]: "" },
					css: HIDE_NATIVE_REVEAL_STYLE.css,
				}
			: null,
	);
</script>

<svelte:head>
	{#if serverStyle}<svelte:element this={"style"} {...serverStyle.attrs}
			>{serverStyle.css}</svelte:element
		>{/if}
</svelte:head>
<Part
	tag="input"
	bind:ref
	state={input.state}
	attrs={passwordFieldStateMapping}
	id={textControl.id}
	autocapitalize="off"
	autocorrect="off"
	spellcheck={false}
	{...textControl.props}
	{...attachments}
	class={HIDE_NATIVE_REVEAL_CLASS_NAME}
	user={rest}
	after={[textControl.after, { type: input.type, autocomplete: input.autoComplete }]}
/>
