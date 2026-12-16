import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import type { Metadata } from "next";
import { SignOutButton } from "@/components/app/sign-out-button";
import { contactEmail } from "@/lib/contact";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

export default function BannedPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="tile w-full max-w-md overflow-hidden text-center">
        <div className="border-b-4 border-danger bg-danger-soft px-6 py-6">
          <LogoMark className="mx-auto size-9" />
          <h1 className="mt-3 font-display text-2xl leading-[1.15] font-extrabold tracking-tight text-ink">
            Your account is suspended
          </h1>
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-ink-2">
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
