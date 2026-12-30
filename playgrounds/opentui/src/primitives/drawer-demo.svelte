<script lang="ts">
	import { Button } from "@sohedra/primitives-opentui/button";
	import { Drawer, type DrawerSnapPoint } from "@sohedra/primitives-opentui/drawer";

	const FOCUS = "#38bdf8";
	const button = { border: true, focusedBorderColor: FOCUS, alignSelf: "flex-start" } as const;
	let snapPoint: DrawerSnapPoint | null | undefined = $state(8);
</script>

<Drawer.Root snapPoints={[8, 1]} bind:snapPoint>
	<Drawer.Trigger {...button}><text>Open a sheet</text></Drawer.Trigger>
	<Drawer.Portal>
		<Drawer.Backdrop backgroundColor="#00000080" />
		<Drawer.Viewport justifyContent="flex-end">
			<Drawer.Popup height="80%" border={["top"]} backgroundColor="#1e293b" paddingLeft={1}>
				<Drawer.Title><text>At {snapPoint}</text></Drawer.Title>
				<box flexDirection="row" gap={1}>
					<Button {...button} onPress={() => void (snapPoint = snapPoint === 1 ? 8 : 1)}
						><text>Move</text></Button
					>
					<Drawer.Close {...button}><text>Done</text></Drawer.Close>
				</box>
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
