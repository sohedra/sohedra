<!-- An app's own select, one or many of its options, each with a colored dot. -->
<script lang="ts" generics="Multiple extends boolean = false">
	import { Select } from "#lib/components/select/index.js";
	import type { SelectRootProps } from "#lib/components/select/select-types.js";

	let {
		options,
		placeholder,
		value = $bindable(),
		...root
	}: SelectRootProps<string, Multiple> & {
		options: { value: string; label: string; color: string }[];
		placeholder: string;
	} = $props();
</script>

<Select.Root items={options} bind:value {...root}>
	<Select.Trigger class="app-select">
		<Select.Value {placeholder} />
		<Select.Icon>▾</Select.Icon>
	</Select.Trigger>
	<Select.Portal>
		<Select.Positioner sideOffset={4}>
			<Select.Popup class="app-popup">
				<Select.List>
					{#each options as option (option.value)}
						<Select.Item value={option.value}>
							<span class="dot" style:background={option.color}></span>
							<Select.ItemText>{option.label}</Select.ItemText>
						</Select.Item>
					{/each}
				</Select.List>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>

<style>
	:global(.app-select) {
		display: flex;
		justify-content: space-between;
		width: 240px;
		padding: 8px 12px;
		border: 1px solid #ccc;
		border-radius: 10px;
		background: #fafafa;
	}
	:global(.app-popup) {
		padding: 4px;
		border-radius: 10px;
		background: #fff;
		box-shadow: 0 4px 16px #0003;
	}
	.dot {
		display: inline-block;
		width: 8px;
		height: 8px;
		border-radius: 50%;
	}
</style>
