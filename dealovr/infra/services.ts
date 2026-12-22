// Server-only interfaces for the separate US project. No preview API is connected.
type Vault = {
  lookup: (
    documentId: string,
  ) => Promise<{ key: string; owner: string } | null>;
  activeApprovalWithSignedNda: (
    documentId: string,
    buyer: string,
  ) => Promise<boolean>;
  sign: (bucket: string, key: string, seconds: number) => Promise<string>;
};
export async function signedDocument(
  v: Vault,
  userFromVerifiedSession: string,
  documentId: string,
) {
  if (!userFromVerifiedSession) return null;
  const doc = await v.lookup(documentId);
  if (!doc || !doc.key.startsWith(doc.owner + "/")) return null;
  if (
    doc.owner !== userFromVerifiedSession &&
    !(await v.activeApprovalWithSignedNda(documentId, userFromVerifiedSession))
  )
    return null;
  return v.sign("dealovr-private", doc.key, 60);
}
export const templates = {
  inquiry: {
    subject: "A buyer has a question",
    body: "Open your Dealovr inbox to review the message. Keep private details out of your first reply.",
  },
  access: {
    subject: "A buyer requested financial records",
    body: "Review the buyer and confidentiality agreement before granting access.",
  },
  submitted: {
    subject: "Your listing is in review",
    body: "We received your draft. You can check its status in your seller dashboard.",
  },
};
