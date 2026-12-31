<script lang="ts">
	import {
		Button,
		DirectionProvider,
		Field,
		type FieldRootProps,
		Form,
		keepPage,
		RadioGroup,
		type RadioGroupProps,
		type RadioIndicatorProps,
		type RadioRootProps,
	} from "../../../../src/index.js";
	import AppRadio from "./app-radio.svelte";

	let {
		log = [],
		value: first,
		declines = false,
		field = {},
		sizes = ["small", "medium", "large"],
		values = {},
		isBare = false,
		off = [],
		itemOff = [],
		radio = {},
		indicator = {},
		direction = "ltr",
		...group
	}: Omit<RadioGroupProps<unknown>, "children" | "dir"> & {
		/** What the app is told. */
		log?: string[];
		/** Whether the app's binding takes no change. */
		declines?: boolean;
		field?: FieldRootProps;
		/** Those on the page, by their names, each its own value unless `values` has another. */
		sizes?: readonly string[];
		values?: Record<string, unknown>;
		/** Whether the radios are in the group itself, not each in an item with a label. */
		isBare?: boolean;
		/** Those that are off by themselves, and by their item. */
		off?: readonly string[];
		itemOff?: readonly string[];
		/** The props of each radio and of its dot. */
		radio?: Omit<RadioRootProps<unknown>, "value">;
		indicator?: RadioIndicatorProps;
		direction?: "ltr" | "rtl";
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state.raw(first);
	const given = $derived(first);
	// The test's app gives another value.
	$effect.pre(() => {
		value = given;
	});
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)}>
		<Field.Root name="size" {...field}>
			{#snippet children({ state })}
				<Field.Label data-testid="group-label"><text>Size</text></Field.Label>
				<DirectionProvider {direction}>
					<RadioGroup
						data-testid="group"
						bind:value={
							() => value,
							(next) => {
								if (!declines) {
									value = next;
								}
							}
						}
						{...group}
						onValueChange={(next, details) => {
							log.push(`${JSON.stringify(next)} ${details.reason}`);
							group.onValueChange?.(next, details);
						}}
					>
						{#each sizes as size (size)}
							<AppRadio
								name={size}
								{isBare}
								isItemOff={itemOff.includes(size)}
								{indicator}
								radio={{
									value: size in values ? values[size] : size,
									disabled: off.includes(size),
									...radio,
								}}
							/>
						{/each}
					</RadioGroup>
				</DirectionProvider>
				<Field.Error data-testid="missing" match="valueMissing">Choose one</Field.Error>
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
	<text data-testid="value">{String(JSON.stringify(value))}</text>
</scroll-view>
