<!-- A list of the primitives' demos, and the one picked. -->
<script lang="ts">
	import {
		DirectionProvider,
		keepPage,
		keepScroll,
		type TextDirection,
	} from "@sohedra/primitives-lynx";

	import AccordionDemo from "./accordion-demo.svelte";
	import AutocompleteDemo from "./autocomplete-demo.svelte";
	import AvatarDemo from "./avatar-demo.svelte";
	import ButtonDemo from "./button-demo.svelte";
	import CheckboxDemo from "./checkbox-demo.svelte";
	import ComboboxDemo from "./combobox-demo.svelte";
	import ContextMenuDemo from "./context-menu-demo.svelte";
	import DialogDemo from "./dialog-demo.svelte";
	import DrawerDemo from "./drawer-demo.svelte";
	import FormDemo from "./form-demo.svelte";
	import MenuDemo from "./menu-demo.svelte";
	import NumberDemo from "./number-demo.svelte";
	import OtpDemo from "./otp-demo.svelte";
	import PasswordDemo from "./password-demo.svelte";
	import PopoverDemo from "./popover-demo.svelte";
	import ProgressDemo from "./progress-demo.svelte";
	import ScrollDemo from "./scroll-demo.svelte";
	import SelectDemo from "./select-demo.svelte";
	import SliderDemo from "./slider-demo.svelte";
	import SwitchDemo from "./switch-demo.svelte";
	import TabsDemo from "./tabs-demo.svelte";
	import ToastDemo from "./toast-demo.svelte";
	import ToggleDemo from "./toggle-demo.svelte";
	import ToolbarDemo from "./toolbar-demo.svelte";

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
	];

	let picked: (typeof demos)[number] | null = $state.raw(null);
	let direction: TextDirection = $state("ltr");
</script>

<scroll-view
	class="page"
	scroll-orientation="vertical"
	onlayoutchange={keepPage}
	onscroll={keepScroll}
	onscrollend={keepScroll}
>
	<text class="title" accessibility-traits="header">{picked?.name ?? "Primitives"}</text>
	{#if picked}
		<view
			class="link"
			accessibility-element={true}
			accessibility-traits="button"
			ontap={() => (picked = null)}
		>
			<text class="link-text">All demos</text>
		</view>
		<view
			class="link"
			accessibility-element={true}
			accessibility-traits="button"
			ontap={() => (direction = direction === "ltr" ? "rtl" : "ltr")}
		>
			<text class="link-text">Direction: {direction}</text>
		</view>
		<DirectionProvider {direction}><picked.Demo /></DirectionProvider>
	{:else}
		{#each demos as demo (demo.name)}
			<view
				class="link"
				accessibility-element={true}
				accessibility-traits="button"
				ontap={() => (picked = demo)}
			>
				<text class="link-text">{demo.name}</text>
			</view>
		{/each}
	{/if}
</scroll-view>

<style>
	.page {
		width: 100%;
		height: 100%;
		padding: 64px 24px;
		background-color: #ffffff;
	}
	.title {
		margin-bottom: 12px;
		font-size: 24px;
		font-weight: bold;
	}
	.link {
		padding: 14px 0;
	}
	.link-text {
		font-size: 17px;
		color: #c2410c;
	}
</style>
