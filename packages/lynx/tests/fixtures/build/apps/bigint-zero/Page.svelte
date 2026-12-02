<script>
	// `0n` and `-0n` in a component's script, in its markup and in a main-thread function, which the
	// engine of Lynx 4.2 can't load from the main thread's bytecode, beside BigInt literals it can.
	import { mainThreadRef } from "@sohedra/lynx";

	let { count = 0n } = $props();
	const negated = $derived(-0n - count);
	const taps = mainThreadRef(0);

	function onTap() {
		"main thread";
		taps.current = Number(BigInt(taps.current) + 0n) + 1;
	}
</script>

<view main-thread:ontap={onTap}>
	<text>{count + 0n} {negated} {count + (1n << 64n)}</text>
</view>
