// The signup form's server side: the schema checks the submitted FormData, and the server alone
// knows which emails are registered.

import { form } from "$app/server";
import { invalid } from "@sveltejs/kit";

import { MESSAGES, signupFormDataSchema, TAKEN_EMAIL } from "#lib/signup.js";

/** Signs a user up, or answers with an issue per invalid field. */
export const signup = form(signupFormDataSchema, (data, issue) => {
	if (data.email === TAKEN_EMAIL) {
		invalid(issue.email(MESSAGES.emailTaken));
	}
	return { submitted: data };
});
