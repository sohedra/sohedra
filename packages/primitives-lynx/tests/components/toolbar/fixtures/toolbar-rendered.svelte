<script lang="ts">
	import {
		Fieldset,
		keepPage,
		Menu,
		type MenuTriggerProps,
		NumberField,
		type NumberFieldRootProps,
		Popover,
		type PopoverTriggerProps,
		Switch,
		Toggle,
		ToggleGroup,
		Toolbar,
	} from "../../../../src/index.js";
	import AppTool from "./app-tool.svelte";

	let {
		log = [],
		orientation,
		isOff = false,
		isShareOff = false,
		isFieldsetOff = false,
		number = {},
	}: {
		log?: string[];
		orientation?: "horizontal" | "vertical";
		/** Whether each of its buttons is off, and whether the fieldset around it is. */
		isOff?: boolean;
		/** Whether the popover's trigger says so itself. */
		isShareOff?: boolean;
		isFieldsetOff?: boolean;
		number?: NumberFieldRootProps;
	} = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Fieldset.Root disabled={isFieldsetOff}>
		<Toolbar.Root {orientation}>
			<AppTool name="bold" disabled={isOff}>
				{#snippet render({ props, children })}
					<Toggle
						{...props}
						style={({ disabled }) => (disabled ? "opacity: 0.4" : "opacity: 1")}
						onPressedChange={(on) => log.push(`bold ${on}`)}
					>
						{@render children?.()}
					</Toggle>
				{/snippet}
			</AppTool>
			<ToggleGroup onValueChange={(sides) => log.push(`side ${sides.join()}`)}>
				{#each ["left", "right"] as side (side)}
					<AppTool name={side} disabled={isOff}>
						{#snippet render({ props, children })}
							<Toggle {...props} value={side}>{@render children?.()}</Toggle>
						{/snippet}
					</AppTool>
				{/each}
			</ToggleGroup>
			<AppTool name="spelling" disabled={isOff}>
				{#snippet render({ props, children })}
					<Switch.Root {...props} onCheckedChange={(on) => log.push(`spelling ${on}`)}>
						{@render children?.()}
					</Switch.Root>
				{/snippet}
			</AppTool>
			<Popover.Root onOpenChange={(open) => log.push(`share ${open}`)}>
				<AppTool name="share" disabled={isOff}>
					{#snippet render({ props, children })}
						<Popover.Trigger {...props as PopoverTriggerProps} disabled={isOff || isShareOff}>
							{@render children?.()}
						</Popover.Trigger>
					{/snippet}
				</AppTool>
			</Popover.Root>
			<Menu.Root onOpenChange={(open) => log.push(`more ${open}`)}>
				<AppTool name="more" disabled={isOff}>
					{#snippet render({ props, children })}
						<Menu.Trigger {...props as MenuTriggerProps}>{@render children?.()}</Menu.Trigger>
					{/snippet}
				</AppTool>
			</Menu.Root>
			<NumberField.Root defaultValue={12} {...number}>
				<Toolbar.Input data-testid="size">
					{#snippet render({ props })}<NumberField.Input {...props} />{/snippet}
				</Toolbar.Input>
			</NumberField.Root>
			<AppTool name="help" ontap={() => log.push("help")} />
			<Toolbar.Link data-testid="site"><text>site</text></Toolbar.Link>
		</Toolbar.Root>
	</Fieldset.Root>
</scroll-view>
