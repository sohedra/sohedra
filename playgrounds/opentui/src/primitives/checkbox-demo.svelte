<script lang="ts">
	import { Checkbox } from "@sohedra/primitives-opentui/checkbox";
	import { CheckboxGroup } from "@sohedra/primitives-opentui/checkbox-group";
	import { Field } from "@sohedra/primitives-opentui/field";
	import { Radio } from "@sohedra/primitives-opentui/radio";
	import { RadioGroup } from "@sohedra/primitives-opentui/radio-group";

	import { showFocus } from "../show-focus.js";

	const TOPPINGS = ["Ham", "Olives", "Corn"];
	let toppings = $state(["Ham"]);
	let size: string | null | undefined = $state("Small");
</script>

<Field.Root name="toppings">
	<CheckboxGroup bind:value={toppings} allValues={TOPPINGS}>
		<Checkbox.Root parent alignSelf="flex-start" {@attach showFocus}>
			{#snippet children({ state })}
				<text>{state.indeterminate ? "[-]" : state.checked ? "[x]" : "[ ]"} All toppings</text>
			{/snippet}
		</Checkbox.Root>
		{#each TOPPINGS as topping (topping)}
			<Checkbox.Root value={topping} marginLeft={2} alignSelf="flex-start" {@attach showFocus}>
				{#snippet children({ state })}
					<text>{state.checked ? "[x]" : "[ ]"} {topping}</text>
				{/snippet}
			</Checkbox.Root>
		{/each}
	</CheckboxGroup>
</Field.Root>
<text marginBottom={1}>{toppings.join(", ") || "No toppings"}</text>
<RadioGroup bind:value={size}>
	{#each ["Small", "Medium", "Large"] as each (each)}
		<Radio.Root
			value={each}
			disabled={each === "Medium"}
			alignSelf="flex-start"
			{@attach showFocus}
		>
			{#snippet children({ state })}
				<text fg={state.disabled ? "#777777" : "#ffffff"}
					>{state.checked ? "(o)" : "( )"} {each}{state.disabled ? ", sold out" : ""}</text
				>
			{/snippet}
		</Radio.Root>
	{/each}
</RadioGroup>
<text>{size}</text>
