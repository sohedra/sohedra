<!--
  An open select in a padded block of direction `dir`, in a DirectionProvider of that direction,
  whose trigger, popup and item text take the given styles; the selected item's text is
  `data-testid="item-text"`. The demo has no direction, wrapper or item text styles.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Select } from "#lib/components/select/index.js";

	let {
		dir = "ltr",
		wrapperStyle = "margin-left: 100px; min-height: 600px; padding-top: 96px",
		defaultValue = "with-longer-label",
		triggerStyle,
		valueText = "With longer label",
		placeholder,
		popupStyle,
		itemTextStyle,
		withItemText = true,
	}: {
		dir?: "ltr" | "rtl";
		wrapperStyle?: string;
		defaultValue?: string | null;
		triggerStyle?: string;
		valueText?: string | null;
		placeholder?: string;
		popupStyle?: string;
		itemTextStyle?: string;
		withItemText?: boolean;
	} = $props();
</script>

{#snippet valueChildren()}{valueText}{/snippet}

<div {dir} style={wrapperStyle}>
	<DirectionProvider direction={dir}>
		<Select.Root open {defaultValue}>
			<Select.Trigger data-testid="trigger" style={triggerStyle}>
				<Select.Value
					data-testid="value"
					{placeholder}
					children={valueText === null ? undefined : valueChildren}
				/>
			</Select.Trigger>
			<Select.Portal>
				<Select.Positioner data-testid="positioner">
					<Select.Popup style={popupStyle}>
						{#if withItemText}
							<Select.Item value="with-longer-label">
								<Select.ItemText data-testid="item-text" style={itemTextStyle}
									>With longer label</Select.ItemText
								>
							</Select.Item>
							<Select.Item value="other"
								><Select.ItemText>Other option</Select.ItemText></Select.Item
							>
						{:else}
							<Select.Item value="with-longer-label">With longer label</Select.Item>
							<Select.Item value="other">Other option</Select.Item>
						{/if}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</DirectionProvider>
</div>
