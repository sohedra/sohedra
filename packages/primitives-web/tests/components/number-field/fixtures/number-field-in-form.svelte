<!--
  A number field in a plain `<form>` with Submit and Reset buttons; submitting is prevented and
  reported through `onFormSubmit`. A second, empty form with the id `other` sits beside it, for a
  field whose `form` prop names it.
-->
<script lang="ts">
	import { NumberField, type NumberFieldRootProps } from "#lib/components/number-field/index.js";

	let {
		onFormSubmit,
		onOtherSubmit,
		...rest
	}: {
		onFormSubmit?: (event: SubmitEvent) => void;
		onOtherSubmit?: (event: SubmitEvent) => void;
	} & NumberFieldRootProps = $props();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onFormSubmit?.(event);
	}

	function handleOtherSubmit(event: SubmitEvent) {
		event.preventDefault();
		onOtherSubmit?.(event);
	}
</script>

<form id="other" onsubmit={handleOtherSubmit}></form>
<form onsubmit={handleSubmit}>
	<NumberField.Root {...rest}>
		<NumberField.Input aria-label="Amount" />
	</NumberField.Root>
	<button type="submit">Submit</button>
	<button type="reset">Reset</button>
</form>
