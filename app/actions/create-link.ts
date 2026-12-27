"use server";

import { Redis } from "@upstash/redis";
import { revalidatePath } from "next/cache";
import { auth0 } from "@/lib/auth0";
import { isUsableSlug, RESERVED_SLUG_ERROR } from "@/lib/utils";
import type { ShortlinkData } from "@/types";

const redis = Redis.fromEnv();

/**
 * Creates a new shortlink and returns the result.
 *
 * @param destination the URL to shorten
 * @param customSlug the desired slug
 * @param ttl the expire time, in seconds. Defaults to 3600 (one hour). Pass `-1` to prevent expiration.
 * @returns {Promise<{ success: true; data: string }>} an object containing
 *          a success flag and the newly created shortlink data.
 */
export async function createLink(
	destinationUrl: string,
	customSlug?: string,
	ttl: number = 60 * 60, // one hour
) {
	if (!(await auth0.getSession())) {
		return { success: false, error: "Not signed in" };
	}

	try {
		const slug =
			customSlug?.trim().toLowerCase() ||
			Math.random().toString(36).substring(2, 8);

		if (!isUsableSlug(slug)) {
			return { success: false, error: RESERVED_SLUG_ERROR };
		}

		const exists = await redis.exists(slug);
		if (!exists) {
			const p = redis.multi();
			p.hset(slug, {
				destinationUrl: destinationUrl.trim(),
				createdAt: new Date().toISOString(),
				visits: 0,
			});

			if (ttl !== -1) {
				p.expire(slug, ttl);
			}

			await p.exec();

			const newShortlink: ShortlinkData = {
				key: slug,
				destinationUrl,
				url: `${process.env.NEXT_PUBLIC_BASE_URL}/${slug}`,
				createdAt: Date().toString(),
				ttl: ttl,
			};

			revalidatePath("/links");

			return { success: true, data: newShortlink };
		}

		console.error("Error creating link: key already exists");
		return {
			success: false,
			error: "Failed to create link (key already exists)",
		};
	} catch (error) {
		console.error("Error creating link:", error);
		return { success: false, error: "Failed to create link" };
	}
}
