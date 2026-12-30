<!-- The primitives' demos, one tab each, and the one picked. -->
<script lang="ts">
	import { Tabs } from "@sohedra/primitives-opentui/tabs";

	import AccordionDemo from "./primitives/accordion-demo.svelte";
	import AutocompleteDemo from "./primitives/autocomplete-demo.svelte";
	import AvatarDemo from "./primitives/avatar-demo.svelte";
	import ButtonDemo from "./primitives/button-demo.svelte";
	import CheckboxDemo from "./primitives/checkbox-demo.svelte";
	import ComboboxDemo from "./primitives/combobox-demo.svelte";
	import ContextMenuDemo from "./primitives/context-menu-demo.svelte";
	import DialogDemo from "./primitives/dialog-demo.svelte";
	import DrawerDemo from "./primitives/drawer-demo.svelte";
	import FormDemo from "./primitives/form-demo.svelte";
	import MenuDemo from "./primitives/menu-demo.svelte";
	import MenubarDemo from "./primitives/menubar-demo.svelte";
	import NumberDemo from "./primitives/number-demo.svelte";
	import OtpDemo from "./primitives/otp-demo.svelte";
	import PasswordDemo from "./primitives/password-demo.svelte";
	import PopoverDemo from "./primitives/popover-demo.svelte";
	import ProgressDemo from "./primitives/progress-demo.svelte";
	import ScrollDemo from "./primitives/scroll-demo.svelte";
	import SelectDemo from "./primitives/select-demo.svelte";
	import SliderDemo from "./primitives/slider-demo.svelte";
	import SwitchDemo from "./primitives/switch-demo.svelte";
	import TabsDemo from "./primitives/tabs-demo.svelte";
	import ToastDemo from "./primitives/toast-demo.svelte";
	import ToggleDemo from "./primitives/toggle-demo.svelte";
	import ToolbarDemo from "./primitives/toolbar-demo.svelte";
	import TooltipDemo from "./primitives/tooltip-demo.svelte";

	const demos = [
		{ name: "Accordion", Demo: AccordionDemo },
		{ name: "Autocomplete", Demo: AutocompleteDemo },
		{ name: "Avatar", Demo: AvatarDemo },
		{ name: "Button", Demo: ButtonDemo },
		{ name: "Checkbox", Demo: CheckboxDemo },
		{ name: "Combobox", Demo: ComboboxDemo },
		{ name: "Context menu", Demo: ContextMenuDemo },
		{ name: "Dialog", Demo: DialogDemo },
		{ name: "Drawer", Demo: DrawerDemo },
		{ name: "Form", Demo: FormDemo },
		{ name: "Menu", Demo: MenuDemo },
		{ name: "Menubar", Demo: MenubarDemo },
		{ name: "Number", Demo: NumberDemo },
		{ name: "OTP", Demo: OtpDemo },
		{ name: "Password", Demo: PasswordDemo },
		{ name: "Popover", Demo: PopoverDemo },
		{ name: "Progress", Demo: ProgressDemo },
		{ name: "Scroll", Demo: ScrollDemo },
		{ name: "Select", Demo: SelectDemo },
		{ name: "Slider", Demo: SliderDemo },
		{ name: "Switch", Demo: SwitchDemo },
		{ name: "Tabs", Demo: TabsDemo },
		{ name: "Toast", Demo: ToastDemo },
		{ name: "Toggle", Demo: ToggleDemo },
		{ name: "Toolbar", Demo: ToolbarDemo },
		{ name: "Tooltip", Demo: TooltipDemo },
	];
	const first = "Button";

	let isListFocused = $state(false);
	const activeColor = $derived(isListFocused ? "#2563EB" : "#334155");
</script>

<Tabs.Root
	defaultValue={first}
	orientation="vertical"
	flexDirection="row"
	width="100%"
	height="100%"
>
	<Tabs.List activateOnFocus width={14} border={["right"]}>
		{#each demos as { name } (name)}
			<Tabs.Tab
				value={name}
				id={`demo-${name}`}
				focused={name === first}
				onFocus={() => (isListFocused = true)}
				onBlur={() => (isListFocused = false)}
			>
				{#snippet render({ props, state, children })}
					<box {...props} backgroundColor={state.active ? activeColor : undefined}>
						{@render children?.()}
					</box>
				{/snippet}
				<text>{name}</text>
			</Tabs.Tab>
		{/each}
	</Tabs.List>
	{#each demos as { name, Demo } (name)}
		<Tabs.Panel value={name} paddingLeft={2} flexGrow={1}><Demo /></Tabs.Panel>
	{/each}
</Tabs.Root>
