"use client";

import { Button } from "@/components/ui";

/** حمّل المقايسة PDF: من الطباعة في المتصفح ("حفظ كـ PDF")، عشان العربي يطلع مظبوط */
export function PdfButton({ name, onError }: { name: string; onError?: () => void }) {
  const pdf = () => {
    const title = document.title;
    document.title = `مقايسة ${name}`; // اسم الملف المقترح
    try {
      window.print();
    } catch {
      onError?.();
    } finally {
      document.title = title;
    }
  };
  return (
    <Button variant="outline" onClick={pdf}>
      حمّل PDF
    </Button>
  );
}
