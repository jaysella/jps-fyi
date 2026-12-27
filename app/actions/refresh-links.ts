"use server";

import { revalidatePath } from "next/cache";
import { auth0 } from "@/lib/auth0";

export async function refreshLinks() {
	if (!(await auth0.getSession())) {
		return { success: false, error: "Not signed in" };
	}

	revalidatePath("/links");
	return { success: true };
}
