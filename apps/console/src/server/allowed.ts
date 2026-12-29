/** What the pages of the console use. Everything else in the API stays out of reach from here. */
const allowed = [
  /^\/(admin|doctor|gate|announcements|notifications)(\/|$)/,
  /^\/(auth\/me|club)$/,
  /^\/auth\/(forgot|reset)-password$/,
];

/** The part of the path after /api/v1, or null when the console has no business there. */
export function allowedPath(pathname: string): string | null {
  const path = pathname.replace(/^\/api\/v1/, '');
  // `..` and encoded slashes could turn an allowed path into another one.
  if (/%2f|%5c|\\|\/\.|%2e/i.test(path)) return null;
  return allowed.some((pattern) => pattern.test(path)) ? path : null;
}
