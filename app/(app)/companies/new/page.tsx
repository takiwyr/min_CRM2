import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CompanyForm } from "@/components/companies/company-form";

export default function NewCompanyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href="/companies"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Doanh nghiệp
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Doanh nghiệp mới</h1>
      <Card>
        <CardContent className="p-6">
          <CompanyForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
