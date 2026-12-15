import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { VerifySearchForm } from "./VerifySearchForm";

// Only the manual search form is Admin-only. The result page /verify/[certificateNo]
// (target of the QR code printed on certificates) must stay public.
export default async function VerifySearchPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect(user ? "/dashboard" : "/login");
  }
  return <VerifySearchForm />;
}
