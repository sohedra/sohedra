// The part contract Toolbar's parts keep. Group, Button, Link, Input and Separator are placed
// within a Toolbar.Root, which takes the suite's `disabled` state and disables the part.

import type { Component } from "svelte";

import ToolbarButton from "#lib/components/toolbar/toolbar-button.svelte";
import ToolbarGroup from "#lib/components/toolbar/toolbar-group.svelte";
import ToolbarInput from "#lib/components/toolbar/toolbar-input.svelte";
import ToolbarLink from "#lib/components/toolbar/toolbar-link.svelte";
import ToolbarRoot from "#lib/components/toolbar/toolbar-root.svelte";
import ToolbarSeparator from "#lib/components/toolbar/toolbar-separator.svelte";
import type {
	ToolbarButtonState,
	ToolbarGroupState,
	ToolbarInputState,
	ToolbarLinkState,
	ToolbarRootState,
	ToolbarSeparatorState,
} from "#lib/components/toolbar/toolbar-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import ToolbarRootWrapper from "./fixtures/toolbar-root-wrapper.svelte";

type Part = Component<Record<string, unknown>>;

const source = (file: string) => ({
	url: new URL(`../../../src/components/toolbar/${file}`, import.meta.url).href,
	name: "default",
});
const wrapper = {
	url: new URL("./fixtures/toolbar-root-wrapper.svelte", import.meta.url).href,
	name: "default",
};
const disabledState = {
	attribute: "data-disabled",
	on: { disabled: true },
	off: { disabled: false },
	isOn: (state: { disabled: boolean }) => state.disabled,
};

const rootSetup: ConformanceSetup<ToolbarRootState> = {
	part: ToolbarRoot as Part,
	defaultTag: "div",
	server: { part: source("toolbar-root.svelte") },
	state: disabledState,
};
describeConformance("Toolbar.Root", () => rootSetup);

const groupSetup: ConformanceSetup<ToolbarGroupState> = {
	part: ToolbarGroup as Part,
	wrapper: ToolbarRootWrapper,
	defaultTag: "div",
	server: { part: source("toolbar-group.svelte"), wrapper },
	state: disabledState,
};
describeConformance("Toolbar.Group", () => groupSetup);

const buttonSetup: ConformanceSetup<ToolbarButtonState> = {
	part: ToolbarButton as Part,
	wrapper: ToolbarRootWrapper,
	defaultTag: "button",
	server: { part: source("toolbar-button.svelte"), wrapper },
	state: disabledState,
};
describeConformance("Toolbar.Button", () => buttonSetup);

/** Its state has no boolean the suite could toggle. */
const linkSetup: ConformanceSetup<ToolbarLinkState> = {
	part: ToolbarLink as Part,
	wrapper: ToolbarRootWrapper,
	defaultTag: "a",
	server: { part: source("toolbar-link.svelte"), wrapper },
};
describeConformance("Toolbar.Link", () => linkSetup);

/** A void element without children. */
const inputSetup: ConformanceSetup<ToolbarInputState> = {
	part: ToolbarInput as Part,
	wrapper: ToolbarRootWrapper,
	defaultTag: "input",
	childless: true,
	server: { part: source("toolbar-input.svelte"), wrapper },
	state: disabledState,
	axe: { props: { "aria-label": "Search" } },
};
describeConformance("Toolbar.Input", () => inputSetup);

/** Its state has no boolean the suite could toggle. */
const separatorSetup: ConformanceSetup<ToolbarSeparatorState> = {
	part: ToolbarSeparator as Part,
	wrapper: ToolbarRootWrapper,
	defaultTag: "div",
	server: { part: source("toolbar-separator.svelte"), wrapper },
};
describeConformance("Toolbar.Separator", () => separatorSetup);
