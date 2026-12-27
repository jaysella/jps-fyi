"use server";

import { Redis } from "@upstash/redis";
import { revalidatePath } from "next/cache";
import { auth0 } from "@/lib/auth0";
import { isUsableSlug, RESERVED_SLUG_ERROR } from "@/lib/utils";

const redis = Redis.fromEnv();

export async function updateShortlink(
	oldKey: string,
	args?: { newKey?: string; newDestinationUrl?: string; newTTL?: number },
) {
	if (!(await auth0.getSession())) {
		return { success: false, error: "Not signed in" };
	}

	try {
		const key = args?.newKey?.trim().toLowerCase() || oldKey;

		if (key !== oldKey && !isUsableSlug(key)) {
			return { success: false, error: RESERVED_SLUG_ERROR };
		}

		// Rename outside the transaction so a taken slug stops the other edits
		if (key !== oldKey && !(await redis.renamenx(oldKey, key))) {
			throw new Error(`Rename failed: "${key}" already exists`);
		}

		const p = redis.multi();

		if (args?.newDestinationUrl) {
			p.hset(key, {
				destinationUrl: args?.newDestinationUrl.trim(),
			} as Record<string, string>);
		}

		if (typeof args?.newTTL !== "undefined") {
			if (args.newTTL === -1) {
				p.persist(key);
			} else {
				p.expire(key, args.newTTL);
			}
		}

		// Execute transaction with all edits (Upstash rejects an empty one)
		if (p.length() > 0) {
			await p.exec();
		}

		revalidatePath("/links");
		return { success: true };
	} catch (error) {
		console.error("Failed to update URL:", error);
		return { success: false, error: "Failed to update URL" };
	}
}
