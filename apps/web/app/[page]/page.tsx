import { notFound } from "next/navigation";
export function generateStaticParams() {
  return "wallet privacy shadow lens forge developers about docs roadmap privacy-policy terms changelog project-docs"
    .split(" ")
    .map((page) => ({ page }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (!generateStaticParams().some((p) => p.page === page)) notFound();
  return null;
}
