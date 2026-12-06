/** إيميل أو رقم موبايل بعد توحيد الصيغة */
export type Identifier =
  | { kind: "email"; value: string }
  | { kind: "phone"; value: string };

/** يحوّل الأرقام العربية (٠-٩) والفارسي (۰-۹) لأرقام إنجليزي */
export function toLatinDigits(s: string) {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * يفهم اللي المستخدم كتبه: إيميل، أو موبايل مصري بأي صيغة
 * (01012345678 أو +20 101 234 5678 أو ٠١٠١٢٣٤٥٦٧٨). لو مش مفهوم يرجّع null.
 */
export function parseIdentifier(input: string): Identifier | null {
  const raw = toLatinDigits(input.trim());
  if (raw.includes("@")) {
    const email = raw.toLowerCase();
    return EMAIL.test(email) && email.length <= 254
      ? { kind: "email", value: email }
      : null;
  }
  let digits = raw.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("0020")) digits = digits.slice(4);
  else if (digits.startsWith("20") && digits.length === 12)
    digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  // موبايلات مصر: 010 / 011 / 012 / 015 وبعدها 8 أرقام
  return /^1[0125]\d{8}$/.test(digits)
    ? { kind: "phone", value: `+20${digits}` }
    : null;
}

/** شكل مختصر للعرض: a•••@gmail.com أو 010•••••678 */
export function maskIdentifier(id: Identifier) {
  if (id.kind === "email") {
    const [name, domain] = id.value.split("@") as [string, string];
    return `${name.slice(0, 1)}•••@${domain}`;
  }
  const local = `0${id.value.slice(3)}`;
  return `${local.slice(0, 3)}•••••${local.slice(-3)}`;
}
