export function clipId(s: string) {
  let h = 2166136261;
  for (const c of s.trim().normalize("NFC"))
    h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return h;
}
export const signInURL = "kinehskmobile://connect";
export function readCode(uri: string) {
  return /^kinehskmobile:\/\/connect\?code=([a-f0-9]{64})$/.exec(uri)?.[1];
}
export function safePath(path: string) {
  return /^\/(?![\/\\])[^\\\s]*$/.test(path) && !path.includes("..");
}
export function isSameOriginUrl(url: string, origin: string) {
  return (
    url === origin ||
    url.startsWith(origin + "/") ||
    url.startsWith(origin + "?") ||
    url.startsWith(origin + "#")
  );
}
