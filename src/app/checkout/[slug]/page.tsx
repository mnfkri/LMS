import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parsePricingTiers } from "@/lib/format";
import { eligibleTiers } from "@/lib/eligibility";
import { CheckoutClient } from "@/components/CheckoutClient";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { slug } = await params;
  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) notFound();
  if (!course.published && user.role !== "ADMIN" && user.role !== "INSTRUCTOR") notFound();

  const existingEnrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (existingEnrollment) {
    redirect(`/learn/${course.slug}`);
  }

  const tiers = eligibleTiers(parsePricingTiers(course.pricingTiersJson, course.price), user);

  return (
    <div className="section">
      <div className="container">
        <Link
          href={`/courses/${course.slug}`}
          className="btn btn-ghost btn-sm"
          style={{ paddingLeft: 0, marginBottom: 16 }}
        >
          <ArrowLeft size={16} />
          <span>Kembali ke Detail Program</span>
        </Link>

        <div style={{ marginBottom: 24 }}>
          <p className="hero-eyebrow" style={{ marginBottom: 6 }}>Checkout Pelatihan Absolfin</p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.95rem" }}>
            Pembelian &amp; Aktivasi Akses LMS
          </h1>
        </div>

        <CheckoutClient
          courseId={course.id}
          courseSlug={course.slug}
          courseTitle={course.title}
          courseThumbnail={course.thumbnail}
          tiers={tiers}
        />
      </div>
    </div>
  );
}
