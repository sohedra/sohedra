<script lang="ts" module>
	import type { TabsPanelProps, TabsTabProps, TabsTabValue } from "../../../../src/index.js";

	/** A tab of the app, and its panel: its value is its name unless its props have another. */
	export interface AppTab {
		name: string;
		props?: Partial<TabsTabProps>;
		panel?: Partial<TabsPanelProps>;
	}
</script>

<script lang="ts">
	import {
		Button,
		DirectionProvider,
		Input,
		Tabs,
		type TabsIndicatorProps,
		type TabsListProps,
		type TabsRootProps,
		type TextDirection,
	} from "../../../../src/index.js";
	import AppTabPart from "./tabs-app-tab.svelte";

	let {
		log = [],
		value: givenValue,
		keepsValue = false,
		root = {},
		list = {},
		indicator,
		tabs = [{ name: "Home" }, { name: "Files" }, { name: "Log" }],
		direction,
		told = {},
	}: {
		log?: string[];
		/** The active tab, as the app holds it. */
		value?: TabsTabValue;
		/** The app drops what the tabs write to `value`. */
		keepsValue?: boolean;
		root?: Partial<TabsRootProps>;
		/** The props of the list, or `null` for none. */
		list?: Partial<TabsListProps> | null;
		indicator?: Partial<TabsIndicatorProps>;
		tabs?: AppTab[];
		direction?: TextDirection;
		/** By part: each state it was given. */
		told?: Record<string, object[]>;
	} = $props();

	const valueGiven = $derived(givenValue);
	let value = $derived(valueGiven);

	export const setValue = (next: TabsTabValue) => void (value = next);
	/** What the tabs last wrote to `value`. */
	export const valueNow = () => value;

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	<DirectionProvider {direction}>
		<Tabs.Root
			id="tabs"
			bind:value={() => value, (next) => !keepsValue && (value = next)}
			{...root}
			onValueChange={(next, details) => {
				log.push(`${String(next)}:${details.reason}:${details.activationDirection}`);
				root.onValueChange?.(next, details);
			}}
		>
			{#snippet children({ state: rootState })}
				<text>{tell("Root", rootState)}</text>
				{#if list}
					<Tabs.List id="list" {...list}>
						{#snippet children({ state: listState })}
							{#each tabs as { name, props } (name)}
								<AppTabPart
									{name}
									value={name}
									onState={(state) => void tell(`Tab ${name}`, state)}
									{...props}
								/>
							{/each}
							{#if indicator}
								<Tabs.Indicator id="indicator" {...indicator}>
									{#snippet children({ state })}
										<text
											>{"=".repeat(state.activeTabSize?.width ?? 0)}{tell("Indicator", state)}</text
										>
									{/snippet}
								</Tabs.Indicator>
							{/if}
							{#if tell("List", listState)}<text></text>{/if}
						{/snippet}
					</Tabs.List>
				{/if}
				{#each tabs as { name, props, panel } (name)}
					<Tabs.Panel id={`panel ${name}`} value={props?.value ?? name} {...panel}>
						{#snippet children({ state })}
							<text>{name} panel{tell(`Panel ${name}`, state)}</text>
							<Input id={`input ${name}`} width={10} />
						{/snippet}
					</Tabs.Panel>
				{/each}
			{/snippet}
		</Tabs.Root>
	</DirectionProvider>
	<Button id="after"><text>After</text></Button>
</box>
