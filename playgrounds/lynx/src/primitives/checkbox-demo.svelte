<script lang="ts">
	import { Checkbox } from "@sohedra/primitives-lynx/checkbox";
	import { CheckboxGroup } from "@sohedra/primitives-lynx/checkbox-group";
	import { Field } from "@sohedra/primitives-lynx/field";
	import { Radio } from "@sohedra/primitives-lynx/radio";
	import { RadioGroup } from "@sohedra/primitives-lynx/radio-group";

	const TOPPINGS = ["Ham", "Olives", "Corn"];
	let toppings = $state(["Ham"]);
	let size: string | null | undefined = $state("Small");
	const row = "display: flex; flex-direction: row; align-items: center; padding: 6px 0";
</script>

<Field.Root name="toppings">
	<CheckboxGroup bind:value={toppings} allValues={TOPPINGS}>
		<Field.Item>
			<Field.Label style={row}>
				<Checkbox.Root parent class="box" accessibility-label="All toppings">
					<Checkbox.Indicator class="mark">
						{#snippet children({ state })}
							<text class="tick">{state.indeterminate ? "–" : "✓"}</text>
						{/snippet}
					</Checkbox.Indicator>
				</Checkbox.Root>
				<text>All toppings</text>
			</Field.Label>
		</Field.Item>
		{#each TOPPINGS as topping (topping)}
			<Field.Item style="margin-left: 24px">
				<Field.Label style={row}>
					<Checkbox.Root value={topping} class="box" accessibility-label={topping}>
						<Checkbox.Indicator class="mark"><text class="tick">✓</text></Checkbox.Indicator>
					</Checkbox.Root>
					<text>{topping}</text>
				</Field.Label>
			</Field.Item>
		{/each}
	</CheckboxGroup>
</Field.Root>
<text style="margin: 8px 0 24px">{toppings.join(", ") || "No toppings"}</text>
<Field.Root name="size">
	<RadioGroup bind:value={size}>
		{#each ["Small", "Medium", "Large"] as each (each)}
			<Field.Item disabled={each === "Medium"}>
				<Field.Label style={row}>
					<Radio.Root value={each} class="box round" accessibility-label={each}>
						<Radio.Indicator class="mark"><view class="dot" /></Radio.Indicator>
					</Radio.Root>
					<text>{each}{each === "Medium" ? " (sold out)" : ""}</text>
				</Field.Label>
			</Field.Item>
		{/each}
	</RadioGroup>
</Field.Root>
<text style="margin-top: 8px">{size}</text>

<style>
	:global(.box) {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		margin-right: 8px;
		border: 2px solid #a3a3a3;
		border-radius: 6px;
	}
	:global(.round) {
		border-radius: 12px;
	}
	:global(.box.ui-checked),
	:global(.box.ui-indeterminate) {
		border-color: #ff3e00;
	}
	:global(.box.ui-disabled) {
		opacity: 0.4;
	}
	:global(.mark) {
		transition: opacity 150ms;
	}
	:global(.mark.ui-starting-style),
	:global(.mark.ui-ending-style) {
		opacity: 0;
	}
	.tick {
		color: #ff3e00;
	}
	.dot {
		width: 12px;
		height: 12px;
		border-radius: 6px;
		background-color: #ff3e00;
	}
</style>
