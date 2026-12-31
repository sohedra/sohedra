<script lang="ts">
	import { Menu, type MenuRootActions, type MenuRootProps } from "../../../../src/index.js";

	let {
		told,
		root = {},
		open = $bindable(),
		disabled = false,
		keepMounted = false,
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<MenuRootProps>;
		open?: boolean;
		/** Whether the items are disabled. */
		disabled?: boolean;
		/** Whether the marks of items that aren't ticked stay. */
		keepMounted?: boolean;
	} = $props();

	let actions: MenuRootActions | undefined = $state();
	export const unmount = () => actions?.unmount();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Menu.Root bind:this={actions} bind:open {...root}>
		<Menu.Trigger id="trigger">
			{#snippet children({ state })}<text>View{tell("Trigger", state)}</text>{/snippet}
		</Menu.Trigger>
		<Menu.Portal>
			<Menu.Backdrop>
				{#snippet children({ state })}<text>{tell("Backdrop", state)}</text>{/snippet}
			</Menu.Backdrop>
			<Menu.Positioner sideOffset={1}>
				{#snippet children({ state })}
					<text>{tell("Positioner", state)}</text>
					<Menu.Popup id="popup">
						{#snippet children({ state: of })}
							<text>{tell("Popup", of)}</text>
							<Menu.Viewport>
								{#snippet children({ state: view })}<text>{tell("Viewport", view)}</text>{/snippet}
							</Menu.Viewport>
							<Menu.CheckboxItem id="item wrap" label="wrap" flexDirection="row" {disabled}>
								{#snippet children({ state: item })}
									<text>wrap{tell("CheckboxItem", item)}</text>
									<Menu.CheckboxItemIndicator id="mark wrap" {keepMounted}>
										{#snippet children({ state: mark })}
											<text>
												{tell("CheckboxItemIndicator", mark)}{mark.checked ? "on" : "off"}
											</text>
										{/snippet}
									</Menu.CheckboxItemIndicator>
								{/snippet}
							</Menu.CheckboxItem>
							<Menu.RadioGroup defaultValue="light" {disabled}>
								{#snippet children({ state: group })}
									<text>{tell("RadioGroup", group)}</text>
									<Menu.RadioItem id="item light" value="light" flexDirection="row">
										{#snippet children({ state: item })}
											<text>light{tell("RadioItem", item)}</text>
											<Menu.RadioItemIndicator id="mark light" {keepMounted}>
												{#snippet children({ state: mark })}
													<text>
														{tell("RadioItemIndicator", mark)}{mark.checked ? "on" : "off"}
													</text>
												{/snippet}
											</Menu.RadioItemIndicator>
										{/snippet}
									</Menu.RadioItem>
									<Menu.RadioItem id="item dark" value="dark"><text>dark</text></Menu.RadioItem>
								{/snippet}
							</Menu.RadioGroup>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger id="item more" {disabled}>
									{#snippet children({ state: item })}
										<text>more{tell("SubmenuTrigger", item)}</text>
									{/snippet}
								</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup id="popup more">
											{#snippet children({ state: sub })}
												<text>{tell("submenu's Popup", sub)}</text>
												<Menu.Item id="item zoom"><text>zoom</text></Menu.Item>
											{/snippet}
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
							<Menu.Arrow>
								{#snippet children({ state: at })}<text>{tell("Arrow", at)}</text>{/snippet}
							</Menu.Arrow>
						{/snippet}
					</Menu.Popup>
				{/snippet}
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</box>
