import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignInForm } from "./signin-form";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const userCount = await db.user.count();
  if (userCount === 0) redirect("/setup");

  return <SignInForm />;
}
