// Pure classification of recruiter and ATS emails. Kept free of database and
// network imports so it can be unit tested directly.
export type Classified = { category: string; status: string | null };

export function classify(subject: string, body: string): Classified {
  const t = `${subject}\n${body}`.toLowerCase();
  if (/unfortunately|not (be )?moving forward|other candidates|decided to (pursue|proceed with)|no longer under consideration|regret to/i.test(t))
    return { category: "rejection", status: "rejected" };
  if (/offer letter|pleased to offer|extend an offer/.test(t)) return { category: "offer", status: "offer" };
  if (/interview|schedule (a )?(call|meeting|chat)|availability|calendly|phone screen/.test(t))
    return { category: "interview", status: "interviewing" };
  if (/assessment|coding (test|challenge)|take-home|hackerrank|codesignal/.test(t))
    return { category: "assessment", status: "needs_you" };
  if (/verify|confirm your email|activation/.test(t)) return { category: "verification", status: null };
  if (/thank you for (applying|your (application|interest))|application (received|submitted|confirmation)|we('ve| have) received your application/.test(t))
    return { category: "applied", status: null };
  return { category: "", status: null };
}
