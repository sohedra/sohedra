<!--
  A type test, checked by `pnpm check` and never rendered: a radio group's value type comes from
  its `value` or `defaultValue`, or from its props' type argument, and types `onValueChange`; each
  `@ts-expect-error` must match an error.
-->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	type Sort = "name" | "date";
	type Equal<X, Y> =
		(<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;

	/** Compiles only when `Actual` is exactly `Expected`. */
	function expectType<Expected, Actual>(
		value: Equal<Expected, Actual> extends true ? Actual : never,
	) {
		void value;
	}

	const sort = "name" as Sort;

	const sortProps: Menu.RadioGroup.Props<Sort> = {
		onValueChange: (value) => {
			expectType<Sort, typeof value>(value);
		},
	};
	// @ts-expect-error `defaultValue` must match the group's explicit value type.
	const wrongDefault: Menu.RadioGroup.Props<Sort> = { defaultValue: "other" };
	const wrongHandler: Menu.RadioGroup.Props<Sort> = {
		value: sort,
		// @ts-expect-error `onValueChange` must take the group's value type.
		onValueChange: (value: "other") => {
			void value;
		},
	};
	void [sortProps, wrongDefault, wrongHandler];
</script>

<Menu.RadioGroup value={sort} />
<Menu.RadioGroup {...sortProps} />
<Menu.RadioGroup
	value={sort}
	onValueChange={(value) => {
		expectType<Sort, typeof value>(value);
	}}
/>
<Menu.RadioGroup
	defaultValue={"name" as const}
	onValueChange={(value) => {
		expectType<"name", typeof value>(value);
	}}
/>
<ContextMenu.RadioGroup
	value={sort}
	onValueChange={(value) => {
		expectType<Sort, typeof value>(value);
	}}
/>
<Menu.RadioGroup
	onValueChange={(value) => {
		expectType<unknown, typeof value>(value);
	}}
/>
