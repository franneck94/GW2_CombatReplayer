/** The headers of a page without what forbids to show it in a frame */
export function withoutFrameBan(headers: Record<string, string[]>): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(headers).flatMap(([name, values]) => {
      if (/^x-frame-options$/i.test(name)) return [];
      if (/^content-security-policy$/i.test(name)) return [[name, values.map((value) => value.replace(/frame-ancestors[^;,]*;?/gi, ""))]];
      return [[name, values]];
    }),
  );
}
