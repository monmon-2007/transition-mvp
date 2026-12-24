/**
 * Map backend AI-endpoint failures (analyze-documents, resume parse) to a
 * message that is safe to show the user.
 */
export function aiErrorMessage(status: number, backendError?: unknown): string {
  switch (status) {
    case 429:
      return "You've reached the limit for reading files with AI. You can enter the details yourself, or contact us if you need more.";
    case 404:
      return "We couldn't find your account. Please sign out and sign in again.";
    case 503:
      return "AI analysis is temporarily unavailable. Please try again later or continue manually.";
    case 502:
      // The backend's 502 body carries a message intended for users.
      return typeof backendError === "string" && backendError.trim()
        ? backendError.slice(0, 300)
        : "We couldn't analyze that file. Please try again or continue manually.";
    default:
      return "Something went wrong. Please try again or continue manually.";
  }
}

export async function readBackendError(res: Response): Promise<string | undefined> {
  try {
    const body = await res.json();
    return typeof body?.error === "string" ? body.error : undefined;
  } catch {
    return undefined;
  }
}
