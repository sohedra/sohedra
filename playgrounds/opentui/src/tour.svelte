<script lang="ts">
	import { SyntaxStyle } from "@opentui/core";
	import type { SelectOption } from "@opentui/core";
	import {
		onAnimationTick,
		onKey,
		Portal,
		useRenderer,
		useTerminal,
		useTimeline,
	} from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	const terminal = useTerminal();
	const { nativeScene } = useRenderer();

	const themes = {
		warm: { keyword: "#ff9e64", string: "#e0af68", accent: "#ff9e64" },
		cold: { keyword: "#7aa2f7", string: "#7dcfff", accent: "#7aa2f7" },
	};
	let theme: keyof typeof themes = $state("warm");
	const colors = $derived(themes[theme]);
	const syntaxStyle = $derived(
		SyntaxStyle.fromStyles(
			{ keyword: { fg: colors.keyword }, string: { fg: colors.string } },
			nativeScene,
		),
	);
	$effect(() => {
		const used = syntaxStyle;
		return () => used.destroy();
	});

	const tasks: SelectOption[] = $state([{ name: "Try the arrow keys", description: "" }]);
	let task = $state("");
	let input: OpenTUIElement<"input"> | undefined = $state();
	let isAsking = $state(false);

	function add() {
		if (task === "") return;
		tasks.push({ name: task, description: "" });
		task = "";
	}

	const bar = $state({ width: 0 });
	useTimeline({ duration: 1500, loop: true }).add(bar, { width: 20, duration: 1500 });
	let ticks = $state(0);
	onAnimationTick(8, () => ticks++);

	onKey((key) => {
		if (key.ctrl && key.name === "t") {
			theme = theme === "warm" ? "cold" : "warm";
		} else if (key.name === "f1") {
			isAsking = !isAsking;
		} else if (key.name === "escape") {
			isAsking = false;
		}
	});
</script>

<box flexDirection={terminal.width > 70 ? "row" : "column"} flexGrow={1} gap={1} padding={1}>
	<box title="Tasks" border borderColor={colors.accent} width={34} flexShrink={0}>
		<input
			bind:this={input}
			focused
			placeholder="A new task, then Enter"
			value={task}
			onInput={(value) => (task = value)}
			onSubmit={add}
		/>
		<select options={tasks} showDescription={false} flexGrow={1} minHeight={4} focusable />
		{terminal.focusedElement === input ? "Typing: click the list to move in it" : "In the list"}
	</box>
	<box flexGrow={1} gap={1}>
		<code
			content={`const theme = "${theme}"; // ctrl+t`}
			filetype="typescript"
			{syntaxStyle}
			height={1}
		/>
		<box width={bar.width} height={1} backgroundColor={colors.accent} />
		<text>
			{"|/-\\"[ticks % 4]}
			{terminal.width}x{terminal.height}, drag over text to select it<br />
			<b>f1</b> asks something, <b>ctrl+c</b> ends the app
		</text>
	</box>
</box>

{#if isAsking}
	<Portal>
		<box position="absolute" top={3} left={6} padding={1} border backgroundColor="#1a1b26">
			Is this a dialog? <b>Escape</b> says yes.
		</box>
	</Portal>
{/if}
