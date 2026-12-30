<script lang="ts" module>
	/** A tab of the app: its name is also its value, unless it has another. */
	export interface AppTabInfo {
		readonly name: string;
		readonly value?: unknown;
		readonly disabled?: boolean;
	}
</script>

<script lang="ts">
	import {
		Button,
		DirectionProvider,
		keepPage,
		Tabs,
		type TabsIndicatorProps,
		type TabsListProps,
		type TabsPanelProps,
		type TabsRootChangeEventDetails,
		type TabsRootProps,
		type TabsTabProps,
	} from "../../../../src/index.js";
	import AppTab from "./app-tab.svelte";

	let {
		log = [],
		details = [],
		value = $bindable(),
		declines = false,
		tabs = [{ name: "home" }, { name: "news", disabled: true }, { name: "mail" }, { name: "help" }],
		list = {},
		tab = {},
		panel = {},
		indicator = {},
		isListScrolling = false,
		direction = "ltr",
		...root
	}: Omit<TabsRootProps, "children"> & {
		/** What the app is told: each new value with its reason and direction. */
		log?: string[];
		details?: TabsRootChangeEventDetails[];
		/** Whether the app's binding takes no change. */
		declines?: boolean;
		tabs?: readonly AppTabInfo[];
		/** The props of the list, of each tab, of each panel and of the indicator. */
		list?: Omit<TabsListProps, "children">;
		tab?: Omit<TabsTabProps, "value" | "children">;
		panel?: Omit<TabsPanelProps, "value" | "children">;
		indicator?: Omit<TabsIndicatorProps, "children">;
		/** Whether the app draws the list as a scroll-view. */
		isListScrolling?: boolean;
		direction?: "ltr" | "rtl";
	} = $props();

	const valueOf = (info: AppTabInfo) => ("value" in info ? info.value : info.name);
</script>

{#snippet scrolling({ props, children }: Parameters<NonNullable<TabsListProps["render"]>>[0])}
	<scroll-view {...props} scroll-orientation="horizontal">{@render children?.()}</scroll-view>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<DirectionProvider {direction}>
		<Tabs.Root
			data-testid="root"
			bind:value={
				() => value,
				(next) => {
					if (!declines) {
						value = next;
					}
				}
			}
			{...root}
			onValueChange={(next, change) => {
				log.push(`${JSON.stringify(next)} ${change.reason} ${change.activationDirection}`);
				details.push(change);
				root.onValueChange?.(next, change);
			}}
		>
			<Tabs.List data-testid="list" render={isListScrolling ? scrolling : undefined} {...list}>
				{#each tabs as info (info.name)}
					<AppTab
						data-testid={info.name}
						label={info.name}
						value={valueOf(info)}
						disabled={info.disabled}
						{...tab}
					/>
				{/each}
				<Tabs.Indicator data-testid="indicator" class="indicator" {...indicator} />
			</Tabs.List>
			{#each tabs as info (info.name)}
				<Tabs.Panel data-testid="{info.name} panel" value={valueOf(info)} {...panel}>
					<text>About {info.name}</text>
				</Tabs.Panel>
			{/each}
		</Tabs.Root>
	</DirectionProvider>
	<Button data-testid="after"><text>After</text></Button>
	<text data-testid="value">{JSON.stringify(value) ?? "undefined"}</text>
</scroll-view>

<style>
	:global(.indicator) {
		background-color: blue;
	}
</style>
