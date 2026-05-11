import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CompanyForm } from "@/components/companies/company-form";
import { getCompanyById } from "@/lib/data/companies";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCompanyPage({ params }: PageProps) {
  const { id } = await params;
  const company = await getCompanyById(id);
  if (!company) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href={`/companies/${id}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        {company.name}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Sửa doanh nghiệp</h1>
      <Card>
        <CardContent className="p-6">
          <CompanyForm
            mode="edit"
            companyId={id}
            initial={{
              name: company.name,
              industry: company.industry,
              website: company.website,
              phone: company.phone,
              address: company.address,
              status: company.status,
              notes: company.notes,
              tags: company.tags,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
