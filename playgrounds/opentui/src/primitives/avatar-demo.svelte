<script lang="ts">
	import { Avatar } from "@sohedra/primitives-opentui/avatar";
	import { Button } from "@sohedra/primitives-opentui/button";

	// A face of 12 by 12 pixels, and what is no picture.
	const FACE = Uint8Array.from(
		atob(
			"iVBORw0KGgoAAAANSUhEUgAAAAwAAAAMAgMAAAArG7R0AAAACVBMVEUzQVX6zBUeKTsc23EJAAAAJklEQVR42mNgAALGUAcG1tAABtHQEAax0ClgDGOLrgoBy4HUAAEAuzUIDT3RSh0AAAAASUVORK5CYII=",
		),
		(character) => character.charCodeAt(0),
	);
	const BROKEN = Uint8Array.of(1, 2, 3);
	let isBroken = $state(false);
</script>

<Avatar.Root width={12} height={6} backgroundColor="#334155">
	<Avatar.Image source={isBroken ? BROKEN : FACE} width={12} height={6} />
	<Avatar.Fallback flexGrow={1} alignItems="center" justifyContent="center">
		<text>AB</text>
	</Avatar.Fallback>
</Avatar.Root>
<Button
	border
	focusedBorderColor="#FFFF00"
	alignSelf="flex-start"
	marginTop={1}
	onPress={() => (isBroken = !isBroken)}
>
	<text>{isBroken ? " Mend the picture " : " Break the picture "}</text>
</Button>
