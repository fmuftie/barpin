import { get, put } from "@vercel/blob";

const CACHE_PATH = "private-cache/employee-data.json";

/**
 * Writes a complete new snapshot to a private Blob.
 * The Blob is private: the browser cannot fetch it directly.
 */
export async function writeEmployeeCache(snapshot) {
  return put(CACHE_PATH, JSON.stringify(snapshot), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
    cacheControlMaxAge: 60,
  });
}

/**
 * Reads the latest private snapshot from Blob.
 * useCache:false avoids serving a previous CDN-cached version after overwrite.
 */
export async function readEmployeeCache() {
  const blob = await get(CACHE_PATH, {
    access: "private",
    useCache: false,
  });

  if (!blob) return null;

  const raw = await new Response(blob.stream).text();
  return JSON.parse(raw);
}
