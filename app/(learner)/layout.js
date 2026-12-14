import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserFromCookieServer, getSessionMetaFromCookieServer } from "@/services/api/auth/auth-api";
import { LearnerShell } from "@/components/layout/learner-shell";

export default async function LearnerLayout({ children }) {
  const cookieStore = await cookies();
  const user = getUserFromCookieServer(cookieStore);

  if (!user) {
    redirect("/login");
  }

  // Learner portal is open to anyone with the learner capability — so a
  // sponsor-role account that also attends a course can reach it. Only bounce a
  // session that can't be a learner at all to its own portal.
  const { capabilities } = getSessionMetaFromCookieServer(cookieStore);
  const canLearner = user.role === "learner" || capabilities?.learner === true;
  if (!canLearner) {
    if (user.role === "admin")   redirect("/admin/dashboard");
    if (user.role === "trainer") redirect("/trainer/dashboard");
    if (user.role === "sponsor") redirect("/sponsor/dashboard");
  }

  return <LearnerShell user={user}>{children}</LearnerShell>;
}
