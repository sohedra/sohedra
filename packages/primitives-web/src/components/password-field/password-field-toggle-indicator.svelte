<!--
  @component
  Indicates whether the password is revealed or hidden. Renders a `<span>` element that is hidden
  from assistive technology.
-->
<script lang="ts">
	import { PasswordFieldToggleIndicatorStore } from "@sohedra/primitives-core/password-field";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { webScheduler } from "../../foundation/kernel/index.js";
	import { transitionStatusMapping } from "../../foundation/presence/index.js";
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
		scheduler: webScheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	indicator={indicator.indicator}
	state={indicator.state}
	attrs={transitionStatusMapping}
	keepMounted={false}
	ariaHidden
	user={rest}
/>
