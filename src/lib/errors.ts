/**
 * an error's message, plus its innermost cause's when there is one, e.g.
 * "Request failed due to a network error: GET https://… (read ECONNRESET)"
 */
export function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  let root = error;
  while (root instanceof Error && root.cause !== undefined) {
    root = root.cause;
  }
  return root === error ? message : `${message} (${errorMessage(root)})`;
}
