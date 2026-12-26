<!--
  @component
  Shows whether the password is revealed. Renders a `<box>` element.
-->
<script lang="ts">
	import { PasswordFieldToggleIndicatorStore } from "@sohedra/primitives-core/password-field";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { usePlatform } from "../../foundation/kernel/index.js";
	import {
		PasswordFieldRootContext,
		PasswordFieldToggleContext,
	} from "./password-field-context.js";
	import type { PasswordFieldToggleIndicatorProps } from "./password-field-types.js";

	// 1. Props
	let { match, ref = $bindable(null), ...rest }: PasswordFieldToggleIndicatorProps = $props();

	// 2. Store and context
	const indicator = new PasswordFieldToggleIndicatorStore(() => ({ match }), {
		root: PasswordFieldRootContext.get("PasswordField.ToggleIndicator"),
		toggle: PasswordFieldToggleContext.getOr(null),
		scheduler: usePlatform().scheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	indicator={indicator.indicator}
	state={indicator.state}
	keepMounted={false}
	user={rest}
/>
