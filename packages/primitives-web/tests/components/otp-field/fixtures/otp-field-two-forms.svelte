<!--
  The demo with `autoSubmit` in one form, and an Input outside any Field in a second form after it,
  which the in-form shell can't show: each form reports its submissions (`onSubmit`, `onOtherSubmit`).
-->
<script lang="ts">
	import { Input } from "#lib/components/input/index.js";

	import OTPFieldDemo from "./otp-field-demo.svelte";

	let {
		onSubmit,
		onOtherSubmit,
	}: {
		onSubmit: (event: SubmitEvent) => void;
		onOtherSubmit: (event: SubmitEvent) => void;
	} = $props();
</script>

<form onsubmit={onSubmit}>
	<OTPFieldDemo autoSubmit />
</form>
<form onsubmit={onOtherSubmit}>
	<Input aria-label="Unrelated input" />
</form>
