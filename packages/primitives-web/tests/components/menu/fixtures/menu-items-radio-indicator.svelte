<!-- The MenuRadioItemIndicator test tree: a button (`buttonText`) that moves a Menu.RadioGroup's value from "a" to "b", whose items each hold a Menu.RadioItemIndicator (item "a"'s has… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRadioItemIndicatorProps } from "#lib/components/menu/menu-types.js";

	let {
		css = "",
		buttonText = "Close",
		keepOtherMounted = true,
		indicator = {},
	}: {
		css?: string;
		buttonText?: string;
		keepOtherMounted?: boolean;
		indicator?: Partial<MenuRadioItemIndicatorProps>;
	} = $props();

	let value = $state("a");
</script>

<div>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<style>${css}</style>`}
	<button type="button" onclick={() => (value = "b")}>{buttonText}</button>
	<!-- The controlled `open`: the menu refuses to close. -->
	<Menu.Root open modal={false} onOpenChange={(_, details) => details.cancel()}>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.RadioGroup {value}>
						<Menu.RadioItem value="a">
							<Menu.RadioItemIndicator data-testid="indicator" {...indicator} />
						</Menu.RadioItem>
						<Menu.RadioItem value="b">
							<Menu.RadioItemIndicator keepMounted={keepOtherMounted} />
						</Menu.RadioItem>
					</Menu.RadioGroup>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</div>
