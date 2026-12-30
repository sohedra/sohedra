// Toolbar's styling hooks on Lynx: the classes its parts render.

/** The classes Toolbar.Root renders. */
export const ToolbarRootClasses = {
	/** Present when the toolbar is disabled. */
	disabled: "ui-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
} as const;

/** The classes Toolbar.Group renders. */
export const ToolbarGroupClasses = {
	/** Present when the group is disabled. */
	disabled: "ui-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
} as const;

/** The classes Toolbar.Button renders. */
export const ToolbarButtonClasses = {
	/** Present when the button is disabled. */
	disabled: "ui-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
	/** Present when the button remains focusable when disabled. */
	focusable: "ui-focusable",
} as const;

/** The classes Toolbar.Link renders. */
export const ToolbarLinkClasses = {
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
} as const;

/** The classes Toolbar.Input renders. */
export const ToolbarInputClasses = {
	/** Present when the input is disabled. */
	disabled: "ui-disabled",
	/**
	 * Indicates the orientation of the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
	/** Present when the input remains focusable when disabled. */
	focusable: "ui-focusable",
} as const;

/** The classes Toolbar.Separator renders. */
export const ToolbarSeparatorClasses = {
	/**
	 * Indicates the orientation of the separator, which is perpendicular to the toolbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
} as const;
