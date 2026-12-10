// Toolbar's styling hooks on the web: the data attributes its parts render.

/** The data attributes Toolbar.Root renders. */
export const ToolbarRootDataAttributes = {
	/** Present when the toolbar is disabled. */
	disabled: "data-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
} as const;

/** The data attributes Toolbar.Group renders. */
export const ToolbarGroupDataAttributes = {
	/** Present when the group is disabled. */
	disabled: "data-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
} as const;

/** The data attributes Toolbar.Button renders. */
export const ToolbarButtonDataAttributes = {
	/** Present when the button is disabled. */
	disabled: "data-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
	/** Present when the button remains focusable when disabled. */
	focusable: "data-focusable",
} as const;

/** The data attributes Toolbar.Link renders. */
export const ToolbarLinkDataAttributes = {
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
} as const;

/** The data attributes Toolbar.Input renders. */
export const ToolbarInputDataAttributes = {
	/** Present when the input is disabled. */
	disabled: "data-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
	/** Present when the input remains focusable when disabled. */
	focusable: "data-focusable",
} as const;

/** The data attributes Toolbar.Separator renders. */
export const ToolbarSeparatorDataAttributes = {
	/**
	 * Indicates the orientation of the separator, which is perpendicular to the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
} as const;
