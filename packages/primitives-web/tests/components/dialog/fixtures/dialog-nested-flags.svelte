<!--
  Dialogs and popovers nested in each other, all open, each with a probe that shows whether its
  popup counts as nested in another floating element.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	import Probe from "./dialog-nested-flag-probe.svelte";
</script>

<Dialog.Root defaultOpen>
	<Probe id="dialog" kind="dialog" />
	<Dialog.Portal>
		<Dialog.Popup>
			<Dialog.Root defaultOpen>
				<Probe id="dialog > dialog" kind="dialog" />
			</Dialog.Root>
			<Popover.Root defaultOpen>
				<Probe id="dialog > popover" kind="popover" />
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup>
							<Popover.Root defaultOpen>
								<Probe id="dialog > popover > popover" kind="popover" />
							</Popover.Root>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>

<Popover.Root defaultOpen>
	<Probe id="popover" kind="popover" />
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<Dialog.Root defaultOpen>
					<Probe id="popover > dialog" kind="dialog" />
					<Dialog.Portal>
						<Dialog.Popup>
							<Dialog.Root defaultOpen>
								<Probe id="popover > dialog > dialog" kind="dialog" />
							</Dialog.Root>
							<Popover.Root defaultOpen>
								<Probe id="popover > dialog > popover" kind="popover" />
							</Popover.Root>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
