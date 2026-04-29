import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";
import { AppShellWithToasts } from "./layout-client";

export const dynamic = "force-dynamic";

export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <AppShellWithToasts>
      <AppShell email={user.email} name={user.name}>
        {children}
      </AppShell>
    </AppShellWithToasts>
  );
}
