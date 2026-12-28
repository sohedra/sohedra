<!-- A menu with a text field, a one-time code field, a slider and a checkbox above its items. -->
<script lang="ts">
	import { Input } from "#lib/components/input/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import { OTPField } from "#lib/components/otp-field/index.js";
	import { Slider } from "#lib/components/slider/index.js";
</script>

<Menu.Root>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Input data-testid="name" />
				<OTPField.Root length={2} validationType="alphanumeric">
					<OTPField.Input data-testid="first" />
					<OTPField.Input data-testid="second" />
				</OTPField.Root>
				<Slider.Root defaultValue={5}>
					<Slider.Control>
						<Slider.Track><Slider.Thumb aria-label="Volume" /></Slider.Track>
					</Slider.Control>
				</Slider.Root>
				<input type="checkbox" aria-label="Muted" />
				<Menu.Item>Apply</Menu.Item>
				<Menu.Item>Last</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
