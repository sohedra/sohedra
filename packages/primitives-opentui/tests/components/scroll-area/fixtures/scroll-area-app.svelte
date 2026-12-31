<script lang="ts">
	import {
		Button,
		DirectionProvider,
		Input,
		ScrollArea,
		type ScrollAreaRootProps,
		type ScrollAreaViewportProps,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		root = {},
		viewport = {},
		direction,
		rows = 12,
		columns = 7,
		controls = false,
		inner = false,
		mounted = true,
	}: {
		log?: string[];
		root?: Partial<ScrollAreaRootProps>;
		viewport?: Partial<ScrollAreaViewportProps>;
		direction?: TextDirection;
		/** How many rows of text there are, and how many cells each takes. */
		rows?: number;
		columns?: number;
		/** Whether a button follows each row, and a text field the last one. */
		controls?: boolean;
		/** Whether the first row is a scroll area of its own. */
		inner?: boolean;
		mounted?: boolean;
	} = $props();

	// A part hears of its own props alone, as in an app that changes one thing.
	const rootProps = $derived(root);
	const viewportProps = $derived(viewport);
	const reads = $derived(direction);
</script>

{#snippet says(id: string, state: object)}
	<text {id}>
		{Object.entries(state)
			.filter(([name, isOn]) => isOn && name !== "cornerHidden")
			.map(([name]) => name)
			.join(" ") || "nothing"}
	</text>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	{#if mounted}
		<DirectionProvider direction={reads}>
			<ScrollArea.Root id="root" width="100%" {...rootProps}>
				{#snippet children({ state })}
					<ScrollArea.Viewport id="viewport" height={4} width="50%" {...viewportProps}>
						{#if inner}
							<ScrollArea.Root id="inner root">
								{#snippet children({ state: innerState })}
									<ScrollArea.Viewport id="inner" height={3}>
										{#each { length: 5 }, row (row)}<text>inner {row}</text>{/each}
									</ScrollArea.Viewport>
									{@render says("inner state", innerState)}
								{/snippet}
							</ScrollArea.Root>
						{/if}
						<ScrollArea.Content id="content">
							{#each { length: rows }, row (row)}
								<text wrapMode="none" width={columns}>line {row}</text>
								{#if controls}
									<Button id={`open ${row}`}><text>Open {row}</text></Button>
								{/if}
							{/each}
							{#if controls}<Input id="note" width={8} />{/if}
						</ScrollArea.Content>
					</ScrollArea.Viewport>
					{@render says("state", state)}
				{/snippet}
			</ScrollArea.Root>
		</DirectionProvider>
	{/if}
	<Button id="after"><text>After</text></Button>
</box>
