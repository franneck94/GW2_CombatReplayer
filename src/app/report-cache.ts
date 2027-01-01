/*
 * A website can take half a minute to make a report, and it has many megabytes. So the reports that were read last
 * stay in the browser, packed. Without a cache, for example on a page without HTTPS, every report is loaded again.
 */
/* a new name whenever more is loaded, so that the reports are loaded again */
const CACHE = "reports-2";
export const KEPT_REPORTS = 20;

export async function keptReport(link: string): Promise<ArrayBuffer | undefined> {
  try {
    const kept = await (await caches.open(CACHE)).match(link);
    return kept?.body ? await new Response(kept.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : undefined;
  } catch {
    return undefined;
  }
}

/** The one that was read longest ago makes room. */
export async function keepReport(link: string, report: ArrayBuffer): Promise<void> {
  try {
    const cache = await caches.open(CACHE);
    const packed = await new Response(new Blob([report]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    await cache.put(link, new Response(packed));
    const links = await cache.keys();
    await Promise.all(links.slice(0, -KEPT_REPORTS).map((old) => cache.delete(old)));
    await caches.delete("reports");
  } catch {
    /* then it is loaded again the next time */
  }
}
