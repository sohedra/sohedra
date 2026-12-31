<script lang="ts" module>
	export interface GroupPageApi {
		/** Puts a value into the app's array as it is, without a new array. */
		push?: (topping: string) => void;
	}
</script>

<script lang="ts">
	import {
		Button,
		CheckboxGroup,
		type CheckboxGroupProps,
		type CheckboxRootProps,
		Field,
		type FieldRootProps,
		Form,
		keepPage,
	} from "../../../../src/index.js";
	import AppTopping from "./app-topping.svelte";

	let {
		log = [],
		api = {},
		value: first,
		field = {},
		toppings = ["ham", "olives", "corn"],
		isBare = false,
		off = [],
		itemOff = [],
		required = [],
		all,
		child = {},
		...group
	}: Omit<CheckboxGroupProps, "children"> & {
		/** What the app is told. */
		log?: string[];
		api?: GroupPageApi;
		field?: FieldRootProps;
		/** Those on the page. */
		toppings?: readonly string[];
		/** Whether the checkboxes are in the group itself, not each in an item with a label. */
		isBare?: boolean;
		/** Those that are off by themselves, by their item, and those that must be ticked. */
		off?: readonly string[];
		itemOff?: readonly string[];
		required?: readonly string[];
		/** A checkbox for all of them, with these props. */
		all?: CheckboxRootProps | undefined;
		/** The props of each topping's checkbox. */
		child?: CheckboxRootProps;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(first);
	const given = $derived(first);
	// The test's app gives another value.
	$effect.pre(() => {
		value = given;
	});
	// Hands the array to the test.
	$effect(() => {
		api.push = (topping) => value?.push(topping);
	});
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)}>
		<Field.Root name="toppings" {...field}>
			{#snippet children({ state })}
				<Field.Label data-testid="group-label"><text>Toppings</text></Field.Label>
				<CheckboxGroup
					data-testid="group"
					bind:value
					{...group}
					allValues={all && ["ham", "olives", "corn"]}
					onValueChange={(next, details) => {
						log.push(`${next.join("+") || "nothing"} ${details.reason}`);
						group.onValueChange?.(next, details);
					}}
				>
					{#if all}
						<AppTopping name="all" checkbox={{ parent: true, ...all }} />
					{/if}
					{#each toppings as topping (topping)}
						<AppTopping
							name={topping}
							{isBare}
							isItemOff={itemOff.includes(topping)}
							checkbox={{
								value: topping,
								disabled: off.includes(topping),
								required: required.includes(topping),
								...child,
							}}
						/>
					{/each}
				</CheckboxGroup>
				<Field.Error data-testid="missing" match="valueMissing">Tick them</Field.Error>
				<Field.Error data-testid="error" match="customError" />
				<text data-testid="state">
					{(["touched", "dirty", "filled", "focused"] as const)
						.filter((name) => state[name])
						.concat(state.valid === null ? [] : ((state.valid ? "valid" : "invalid") as never))
						.join(" ")}
				</text>
			{/snippet}
		</Field.Root>
		<Button data-testid="submit" type="submit"><text>Order</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
	<text data-testid="value">{value ? value.join("+") || "nothing" : String(value)}</text>
</scroll-view>
