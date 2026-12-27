/** The options of a text filter: the collator's, and its locale. */
export interface TextFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Lynx has no language's own rules: texts compare the same in every one. */
	locale?: Intl.LocalesArgument | undefined;
}
