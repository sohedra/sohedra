/** The options of a text filter: the collator's, and its locale. */
export interface TextFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
}
