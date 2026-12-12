const MAX_CANDIDATES_PER_CALL = 100;

// The app uploads every file in its business's folder, named
// `<organization_id>/${Math.random()}${extension}`,
// e.g. `6f1c…/0.8262106278726917.pdf`.
const UPLOADED_FILE_NAME = /^0\.[0-9]+(\.[^./]*)?$/;
const ORGANIZATION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type NoteAttachment = {
  path?: string | null;
  src?: string | null;
};

export type WebhookPayload = {
  old_record?: { attachments?: NoteAttachment[] | null } | null;
};

// Returns the paths of the files attached to the note before the change: the
// files we may delete. The payload is not trusted, so only files that look like
// uploads of the app *in the caller's own business folder* are returned, at
// most MAX_CANDIDATES_PER_CALL. A caller can never point at another business's
// files.
export const getCandidateNames = (
  payload: WebhookPayload,
  organizationId: string,
): string[] => {
  const attachments = payload?.old_record?.attachments;
  if (!Array.isArray(attachments) || !ORGANIZATION_ID.test(organizationId)) {
    return [];
  }
  const getFileName = getFileNameIn(organizationId);

  const names = Array.from(
    new Set(
      attachments
        .map(getFileName)
        .filter((name): name is string => name != null),
    ),
  );

  if (names.length > MAX_CANDIDATES_PER_CALL) {
    console.warn("Too many note attachments, only checking the first ones", {
      count: names.length,
      checked: MAX_CANDIDATES_PER_CALL,
    });
  }

  return names.slice(0, MAX_CANDIDATES_PER_CALL);
};

// Returns the storage path of an attachment, read from its `path`, or from the
// end of its `src` URL when it has no path. Returns null for anything that is
// not a file uploaded by the app in the given business folder (e.g.
// `dir/0.1.pdf`, `../logo.png`, or another business's `<id>/0.1.pdf`), so the
// caller cannot point at other files of the bucket.
const getFileNameIn =
  (organizationId: string) => (attachment?: NoteAttachment | null) => {
    const path =
      typeof attachment?.path === "string" && attachment.path !== ""
        ? attachment.path
        : getLastTwoPathSegments(attachment?.src);
    if (path == null) return null;
    const [folder, name, ...rest] = path.split("/");
    return rest.length === 0 &&
      folder === organizationId &&
      name != null &&
      UPLOADED_FILE_NAME.test(name)
      ? path
      : null;
  };

const getLastTwoPathSegments = (src?: string | null) => {
  if (typeof src !== "string") {
    return null;
  }
  try {
    const segments = new URL(src).pathname.split("/");
    if (segments.length < 2) return null;
    return segments.slice(-2).map(safelyDecodePath).join("/");
  } catch {
    return null;
  }
};

const safelyDecodePath = (path: string) => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};
