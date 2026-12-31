<!--
  A docs-style right-to-left select in a DirectionProvider, whose classes the test's stylesheet
  styles; with `anchored`, the root block is the positioner's anchor. The demo has no classes or
  custom anchor.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Select } from "#lib/components/select/index.js";

	const OPTIONS = [
		{ value: "first", label: "الخيار الأول" },
		{ value: "selected", label: "الخيار المحدد" },
		{ value: "third", label: "الخيار الثالث" },
	];

	let {
		defaultValue,
		anchored = false,
		anchorStyle,
	}: { defaultValue: string; anchored?: boolean; anchorStyle?: string } = $props();

	let anchor = $state<HTMLDivElement | null>(null);
</script>

{#snippet valueLabel(value: unknown)}
	{OPTIONS.find((option) => option.value === value)?.label ?? "اختر"}
{/snippet}

<div dir="rtl" class="rtlFixtureRoot" bind:this={anchor} style={anchorStyle}>
	<DirectionProvider direction="rtl">
		<Select.Root {defaultValue}>
			<Select.Trigger class="rtlFixtureTrigger">
				<Select.Value data-testid="value" children={valueLabel} />
			</Select.Trigger>
			<Select.Portal>
				<Select.Positioner
					anchor={anchored ? () => anchor : undefined}
					class="rtlFixturePositioner"
					data-testid="positioner"
					dir="rtl"
					sideOffset={8}
				>
					<Select.Popup class="rtlFixturePopup" dir="rtl">
						<Select.List class="rtlFixtureList">
							{#each OPTIONS as { label, value } (value)}
								<Select.Item {value} class="rtlFixtureItem">
									<Select.ItemIndicator class="rtlFixtureIndicator">✓</Select.ItemIndicator>
									<Select.ItemText
										class="rtlFixtureText"
										data-testid={value === defaultValue ? "item-text" : undefined}
									>
										{label}
									</Select.ItemText>
								</Select.Item>
							{/each}
						</Select.List>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</DirectionProvider>
</div>
