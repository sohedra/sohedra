<script lang="ts">
	import { Menu, Slider } from "../../../../src/index.js";

	let { log: _log }: { log?: string[] } = $props();
</script>

<Menu.Root defaultOpen>
	<Menu.Trigger id="trigger"><text>Sound</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner align="start">
			<Menu.Popup id="popup" width={12}>
				<Menu.Item id="volume" closeOnClick={false}>
					<Slider.Root width={11}>
						<Slider.Value id="value" />
						<Slider.Control id="control" width={11} height={1}>
							<Slider.Track width="100%" height="100%">
								<Slider.Thumb id="thumb" />
							</Slider.Track>
						</Slider.Control>
					</Slider.Root>
				</Menu.Item>
				<Menu.Item id="mute"><text>Mute</text></Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
