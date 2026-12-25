<svelte:options runes />

<script lang="ts">
	import type { SyntaxStyle } from "@opentui/core";
	import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";

	let { syntaxStyle, ...rest }: { syntaxStyle: SyntaxStyle } & OpenTUIElements["box"] = $props();

	let box = $state<OpenTUIElement<"box">>();
	let anyElement = $state<OpenTUIElement>();
	const flexDirection = "row";
	const tag: string = "box";
	const absent = undefined;
</script>

<box
	bind:this={box}
	flexDirection="column"
	paddingLeft={1}
	width="50%"
	borderStyle="rounded"
	translateX={2}
	whiteSpace="pre"
	renderBefore={(buffer, deltaTime) => void (buffer.width + deltaTime)}
	onMouseDown={(event) => void event.x}
	{...rest}
>
	<text wrapMode="word" focusable attributes={1} content={3}></text>
	<text whiteSpace="pre">
		a <strong fg="red">b</strong> <em>c</em> <a href="https://example.com">d</a><br id="e" />
	</text>
</box>
<box {flexDirection} zIndex={absent} width={absent} onKeyDown={absent} />

<box
	onMouseDown={function () {
		this.borderStyle = "double";
	}}
	onKeyDown={function (key) {
		this.title = key.name;
	}}
	{@attach (node) => {
		node.renderable?.add(node.renderable);
		return () => node.blur();
	}}
/>
<input
	bind:this={anyElement}
	value={4}
	maxLength={3}
	placeholderColor="red"
	onInput={function (value) {
		this.value = value.trim();
	}}
	onSubmit={(value) => void value.length}
/>
<textarea
	initialValue={1}
	onSubmit={(event) => void event}
	onContentChange={(event) => void event}
/>
<ascii-font text={12} font="tiny" />
<select
	options={[]}
	selectedIndex={1}
	onChange={(index, option) => void [index + 1, option?.description]}
/>
<tab-select options={[]} tabWidth={3} onSelect={(index) => void (index + 1)} />
<scrollbox stickyScroll scrollY focused />
<code content="let a" {syntaxStyle} />
<code content="let a" {syntaxStyle} onChunks={(chunks) => chunks} />
<markdown content="# a" {syntaxStyle} concealCode />

<image source="a.png" fit="cover" onLoad={(image) => void image.width} />
<video source="a.mp4" maxFps={30} onReady={(metadata) => void metadata.width} />
<slider orientation="vertical" viewPortSize={2} onChange={(value) => void value.toFixed()} />
<scrollbar orientation="vertical" scrollSize={9} viewportSize={3} scrollPosition={1} />
<text-table content={[]} columnGap={1} />
<frame-buffer width={2} height={2} respectAlpha />
<embedded-terminal cols={80} rows={24} onData={(data) => void data.byteLength} />
<time-to-first-draw precision={1} />

<x-badge label="a" isNew wrapMode="none" onMouseUp={(event) => void event.y} />
<x-badge
	label="a"
	{@attach (node) => {
		node.renderable?.getSelectedText();
	}}
/>
<x-search onInput={(value) => void value.trim()} />

<svelte:element this={tag} flexDirection="row" anything={1} />
<svelte:boundary onerror={(error) => void error}>
	{#snippet failed(error)}<text>{String(error)}</text>{/snippet}
</svelte:boundary>
