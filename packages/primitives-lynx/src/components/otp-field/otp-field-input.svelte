<!--
  @component
  Shows one character of the code. Renders a `<view>` element.
-->
<script lang="ts">
	import { OTPFieldInputStore } from "@sohedra/primitives-core/otp-field";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { attachmentProps, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { otpFieldInputStateMapping } from "./otp-field-attributes.js";
	import { OTPFieldRootContext } from "./otp-field-context.js";
	import type { OTPFieldInputProps, OTPFieldInputState } from "./otp-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: OTPFieldInputProps = $props();

	// 2. Store and context
	const otpField = OTPFieldRootContext.get("OTPField.Input");
	const slot = new OTPFieldInputStore<LynxTypes>({ otpField });

	// 4. Own wiring
	const index = $derived(slot.index);
	const state = $derived(otpField.activeSlotState(index));
	const attachItem = attachCollectionItem(slot.entry, () => ({
		disabled: otpField.disabled,
		label: undefined,
	}));
	const attachments = attachmentProps(attachItem);
</script>

{#snippet character({ state: { value } }: { state: OTPFieldInputState })}
	<text>{value !== "" && otpField.mask ? "•" : value}</text>
{/snippet}

<Part
	bind:ref
	{state}
	attrs={otpFieldInputStateMapping}
	accessibility-elements-hidden={true}
	{...attachments}
	user={rest}
	body={rest.children ? undefined : character}
/>
