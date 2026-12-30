<!--
  @component
  Shows whether the password is revealed. Renders a `<view>` element.
-->
<script lang="ts">
	import { PasswordFieldToggleIndicatorStore } from "@sohedra/primitives-core/password-field";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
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
		scheduler: lynxPlatform.scheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	indicator={indicator.indicator}
	state={indicator.state}
	attrs={transitionStatusMapping}
	keepMounted={false}
	user={rest}
/>
