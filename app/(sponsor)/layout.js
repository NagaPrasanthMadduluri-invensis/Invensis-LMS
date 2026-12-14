import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserFromCookieServer, getSessionMetaFromCookieServer } from "@/services/api/auth/auth-api";
import { SponsorShell } from "@/components/layout/sponsor-shell";

export default async function SponsorLayout({ children }) {
  const cookieStore = await cookies();
  const user = getUserFromCookieServer(cookieStore);

  if (!user) {
    redirect("/login");
  }

  // Sponsor portal is open to anyone with the sponsor capability — not just a
  // sponsor-role account — so a learner who also sponsors others can use it.
  const { capabilities } = getSessionMetaFromCookieServer(cookieStore);
  const canSponsor = user.role === "sponsor" || capabilities?.sponsor === true;
  if (!canSponsor) {
    if (user.role === "admin")   redirect("/admin/dashboard");
    if (user.role === "trainer") redirect("/trainer/dashboard");
    redirect("/dashboard");
  }

  return <SponsorShell user={user}>{children}</SponsorShell>;
}
