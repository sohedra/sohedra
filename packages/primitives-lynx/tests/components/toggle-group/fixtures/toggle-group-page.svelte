<script lang="ts">
	import {
		DirectionProvider,
		keepPage,
		ToggleGroup,
		type ToggleGroupProps,
		type ToggleProps,
	} from "../../../../src/index.js";
	import AppToggle from "../../toggle/fixtures/app-toggle.svelte";

	let {
		log = [],
		value = $bindable(),
		declines = false,
		sides = ["left", "center", "right"],
		off = [],
		isNamed = true,
		toggle = {},
		direction = "ltr",
		...group
	}: Omit<ToggleGroupProps, "children"> & {
		/** What the app is told. */
		log?: string[];
		/** Whether the app's binding takes no change. */
		declines?: boolean;
		/** Its toggles, those that are off, and whether each says its value. */
		sides?: readonly string[];
		off?: readonly string[];
		isNamed?: boolean;
		/** The props of each toggle. */
		toggle?: Omit<ToggleProps, "value" | "children">;
		direction?: "ltr" | "rtl";
	} = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<DirectionProvider {direction}>
		<ToggleGroup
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
				log.push(`${next.join("+") || "none"} ${details.reason}`);
				group.onValueChange?.(next, details);
			}}
		>
			{#each sides as side (side)}
				<AppToggle
					data-testid={side}
					value={isNamed ? side : undefined}
					disabled={off.includes(side)}
					{...toggle}
				>
					{side}
				</AppToggle>
			{/each}
		</ToggleGroup>
	</DirectionProvider>
	<text data-testid="value">{value?.join("+") || "none"}</text>
</scroll-view>
