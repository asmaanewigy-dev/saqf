import { parseIdentifier } from "./identifier";

/**
 * المديرين بيتحددوا من متغير بيئة (ADMINS) فيه إيميلات أو أرقام موبايل مفصولة بفاصلة:
 * ADMINS=owner@example.com,01012345678
 * كده محدش يقدر يخلّي نفسه مدير من الموقع.
 */
export function parseAdmins(value: string | undefined): Set<string> {
  const out = new Set<string>();
  for (const part of (value ?? "").split(/[,\s،]+/)) {
    const id = part ? parseIdentifier(part) : null;
    if (id) out.add(id.value);
  }
  return out;
}

export const isAdmin = (
  user: { email: string | null; phone: string | null } | null,
  admins: Set<string>,
) =>
  !!user &&
  ((!!user.email && admins.has(user.email)) ||
    (!!user.phone && admins.has(user.phone)));
