import { SERVER_API } from "@/lib/api";
import { upstreamFetch } from "@/lib/proxy";

/**
 * A stored picture (`/api/images/:id`), from this server's own copy when it
 * has one, but only while the API still has the picture.
 *
 * Next keeps a `force-cache` copy for up to a year (or until the next web
 * deploy), and a `revalidate` time wouldn't help: only a 200 replaces a stored
 * copy, so a deleted picture's 404 never would. So each request first asks the
 * API whether the picture is still there. A picture never changes under its
 * id, so the id is its ETag and "yes" is an empty 304: one small query, no
 * object storage, no bytes.
 *
 * Anything but a 304 is the answer to pass on: 404 for a deleted picture, 503
 * when the API can't say, or the picture itself.
 */
export async function fetchStoredImage(id: string, fetcher: typeof upstreamFetch = upstreamFetch): Promise<Response> {
  const url = `${SERVER_API}/api/images/${id}`;
  const answer = await fetcher(url, { cache: "no-store", headers: { "If-None-Match": `"${id}"` } });
  if (answer.status !== 304) return answer;
  return fetcher(url, { cache: "force-cache" });
}
