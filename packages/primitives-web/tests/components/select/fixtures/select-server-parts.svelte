<!--
  An open Select with every part and nothing in a Portal, for the server: a Portal renders its
  content only once its container resolves in the browser, so the demo's popup never reaches the
  server HTML.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let { modal = true, defaultValue = "banana" }: { modal?: boolean; defaultValue?: string | null } =
		$props();
</script>

<Select.Root name="fruit" defaultOpen {defaultValue} {modal}>
	<Select.Label>Fruit</Select.Label>
	<Select.Trigger>
		<Select.Value placeholder="Pick a fruit" />
		<Select.Icon>▾</Select.Icon>
	</Select.Trigger>
	<Select.Backdrop />
	<Select.Positioner alignItemWithTrigger={false}>
		<Select.Popup>
			<Select.ScrollUpArrow keepMounted />
			<Select.List>
				<Select.Group>
					<Select.GroupLabel>Fruits</Select.GroupLabel>
					<Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
					<Select.Item value="banana">
						<Select.ItemIndicator>✓</Select.ItemIndicator>
						<Select.ItemText>Banana</Select.ItemText>
					</Select.Item>
				</Select.Group>
				<Select.Separator />
				<Select.Item value="kale" disabled><Select.ItemText>Kale</Select.ItemText></Select.Item>
			</Select.List>
			<Select.ScrollDownArrow keepMounted />
			<Select.Arrow />
		</Select.Popup>
	</Select.Positioner>
</Select.Root>
