import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function VerifyAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect(user ? "/dashboard" : "/login");
  }

  return <>{children}</>;
}
