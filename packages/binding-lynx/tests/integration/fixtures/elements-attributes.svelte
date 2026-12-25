<!--
	Attribute values of every kind: objects, arrays, bare booleans, an empty string, a spread with
	typed values and a null, style directives, a number as an id, and attributes `shown` and `kind`
	add and remove.
-->
<script lang="ts">
	let { shown = true, kind = "card" }: { shown?: boolean; kind?: string | null } = $props();

	const actions = [{ name: "activate", label: "Go" }];
	const rest = {
		muted: true,
		loop: false,
		"sticky-top": true,
		"span-count": 2,
		animation: { name: "fade" },
		title: "plain",
		hidden: null,
	};
</script>

<view class="object" accessibility-actions={actions} data-config={{ a: 1 }}></view>
<view class="array" item-snap={["x", "y"]}></view>
<video class="bare" muted loop></video>
<input class="blank" placeholder="" />
<view class="spread" {...rest}></view>
<video class="explicit" muted={true} loop={false}></video>
<view class="styled" style:color="red" style="padding: 2px;"></view>
<view class="toggle" title={shown ? "on" : null}></view>
<view class="data" data-kind={kind} data-index={3}></view>
<image class="picture" id={5} src="a.png"></image>
