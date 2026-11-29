<!--
  The signup form's plan: a Select of every plan with a placeholder, its popup in a portal. Every
  prop but `trigger` goes to Select.Root, `bind:value` too, so each form library wires its own value.
-->
<script lang="ts">
	import {
		Select,
		type SelectRootProps,
		type SelectTriggerProps,
	} from "@sohedra/primitives-web/select";

	import { type Plan, PLANS } from "./signup.js";

	let {
		value = $bindable(),
		trigger = {},
		...root
	}: SelectRootProps<Plan> & { trigger?: SelectTriggerProps } = $props();
</script>

<Select.Root items={PLANS} bind:value {...root}>
	<Select.Trigger class="select-trigger" {...trigger}>
		<Select.Value placeholder="Choose a plan" />
		<Select.Icon>▾</Select.Icon>
	</Select.Trigger>
	<Select.Portal>
		<Select.Positioner sideOffset={4}>
			<Select.Popup class="select-popup">
				<Select.List>
					{#each PLANS as plan (plan.value)}
						<Select.Item class="select-item" value={plan.value}>
							<Select.ItemIndicator>✓</Select.ItemIndicator>
							<Select.ItemText>{plan.label}</Select.ItemText>
						</Select.Item>
					{/each}
				</Select.List>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
