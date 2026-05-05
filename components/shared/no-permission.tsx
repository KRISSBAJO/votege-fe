import { LockKeyhole } from "lucide-react";

import { Panel } from "@/components/ui/panel";

type NoPermissionProps = {
  title?: string;
  description?: string;
};

export function NoPermission({
  title = "This workspace is not available for your account",
  description = "Sign in with a role that has access to this area, or switch back to the main dashboard.",
}: NoPermissionProps) {
  return (
    <Panel className="rounded-[30px]">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F2E8] text-[#5F673D]">
          <LockKeyhole className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.05em] text-slate-950">
            {title}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            {description}
          </p>
        </div>
      </div>
    </Panel>
  );
}
