import { devCodesEnabled } from "@/server/sendCode";
import { LoginForm } from "./LoginForm";

// بيتقرا وقت الطلب: الدخول بالموبايل متاح بس في وضع التجربة لحد ما نوصّل SMS
export const dynamic = "force-dynamic";

/** تسجيل الدخول بكود (تاسك #21، والإيميل الحقيقي في تاسك #37) */
export default function LoginPage() {
  return <LoginForm phone={devCodesEnabled()} />;
}
