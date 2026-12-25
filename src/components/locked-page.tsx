import Link from "next/link";
import { Lock } from "lucide-react";
import { practiceAction } from "@/lib/step-text";

/** Shown in place of the plan pages, which hold one person's own plan: anyone else is sent on to learn, no sign-in needed. */
export function LockedPage() {
  return (
    <div className="clay mx-auto max-w-xl p-8 text-center">
      <Lock className="mx-auto size-10 text-ink-soft" aria-hidden />
      <h1 className="mt-4 font-display text-4xl font-extrabold">Trang riêng</h1>
      <p className="mt-3 text-lg text-ink-soft">Trang này là lộ trình riêng của chủ trang. Bạn học được mọi bài mà không cần đăng nhập.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/luyen" className="btn btn-primary">{practiceAction(null, null)}</Link>
        <Link href="/dang-nhap" className="btn btn-ghost">Đăng nhập</Link>
      </div>
    </div>
  );
}
