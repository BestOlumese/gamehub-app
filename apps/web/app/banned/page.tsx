import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import type { Metadata } from "next";
import { SignOutButton } from "@/components/app/sign-out-button";
import { contactEmail } from "@/lib/contact";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

export default function BannedPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-line bg-surface text-center shadow-md">
        <div className="border-b border-danger/20 bg-danger-soft/70 px-6 py-7">
          <LogoMark className="mx-auto size-9" />
          <h1 className="mt-3.5 font-display text-2xl leading-[1.15] font-extrabold tracking-tight text-ink">
            Your account is suspended
          </h1>
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-sm leading-relaxed text-ink-2 sm:text-base">
            A moderator suspended this account for breaking the rules. If you think this is a
            mistake, email {contactEmail} from the address on your account.
          </p>
          <div className="mt-6 flex justify-center">
            <SignOutButton variant="secondary" />
          </div>
        </div>
      </div>
    </main>
  );
}
