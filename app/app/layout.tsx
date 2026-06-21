import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

// Server-side gate for the whole /app subtree. Even if middleware is bypassed,
// a signed-out user can never render the assessor — they're sent to sign-in.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }
  return <>{children}</>;
}
