/**
 * عنوان موقع سقف اللي التطبيق بيجيب منه الأسعار.
 * بيتحدد وقت بناء التطبيق في EXPO_PUBLIC_API_URL (مثلاً https://saqf.app).
 * لو مش متحدد: التطبيق بيشتغل بالأسعار التجريبية.
 */
export function apiUrl(path: string, base: string | undefined = process.env.EXPO_PUBLIC_API_URL): string | null {
  const root = base?.trim().replace(/\/+$/, "");
  if (!root || !/^https?:\/\//.test(root)) return null;
  return `${root}${path}`;
}
