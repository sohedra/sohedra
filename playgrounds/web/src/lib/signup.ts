// The signup form every form scenario renders: its options, its messages and its schemas, so the
// remote, TanStack and Formisch pages show the same fields and the same errors.

import * as v from "valibot";

/** The plans the Select offers. */
export const PLANS = [
	{ value: "starter", label: "Starter" },
	{ value: "team", label: "Team" },
	{ value: "enterprise", label: "Enterprise" },
] as const;

/** The ways the RadioGroup offers to be contacted. */
export const CONTACTS = [
	{ value: "email", label: "Email" },
	{ value: "phone", label: "Phone" },
] as const;

/** A plan's value. */
export type Plan = (typeof PLANS)[number]["value"];
/** A contact method's value. */
export type Contact = (typeof CONTACTS)[number]["value"];

/** The message each rule shows, one per field and rule. */
export const MESSAGES = {
	nameRequired: "Enter your name.",
	nameShort: "Use at least 3 characters.",
	emailRequired: "Enter your email.",
	emailInvalid: "Enter a valid email address.",
	emailTaken: "This email is already registered.",
	planRequired: "Choose a plan.",
	termsRequired: "Accept the terms to continue.",
	contactRequired: "Choose how we reach you.",
} as const;

/** The address the server always reports as registered. */
export const TAKEN_EMAIL = "taken@example.com";

const planValues = PLANS.map((plan) => plan.value);
const contactValues = CONTACTS.map((contact) => contact.value);

/** The fields every form library validates, as values (a boolean is a boolean). */
export const signupSchema = v.object({
	name: v.config(
		v.pipe(v.string(), v.nonEmpty(MESSAGES.nameRequired), v.minLength(3, MESSAGES.nameShort)),
		{ abortPipeEarly: true },
	),
	email: v.config(
		v.pipe(v.string(), v.nonEmpty(MESSAGES.emailRequired), v.email(MESSAGES.emailInvalid)),
		{ abortPipeEarly: true },
	),
	plan: v.picklist(planValues, MESSAGES.planRequired),
	terms: v.pipe(v.boolean(), v.value(true, MESSAGES.termsRequired)),
	contact: v.picklist(contactValues, MESSAGES.contactRequired),
	newsletter: v.boolean(),
});

/**
 * The same fields as submitted `FormData` gives them: an unchecked checkbox or switch, or a select
 * with no value, is missing.
 */
export const signupFormDataSchema = v.object({
	...signupSchema.entries,
	name: v.pipe(v.optional(v.string(), ""), signupSchema.entries.name),
	email: v.pipe(v.optional(v.string(), ""), signupSchema.entries.email),
	terms: v.pipe(v.optional(v.boolean(), false), v.value(true, MESSAGES.termsRequired)),
	newsletter: v.optional(v.boolean(), false),
});

/** What a valid signup holds. */
export type Signup = v.InferOutput<typeof signupSchema>;
