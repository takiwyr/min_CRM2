import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ContactForm } from "@/components/contacts/contact-form";
import { listCompaniesForPicker } from "@/lib/data/contacts";

export default async function NewContactPage() {
  const companies = await listCompaniesForPicker();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/contacts">
            <ArrowLeft className="h-4 w-4" />
            Liên hệ
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Liên hệ mới</h1>
        <p className="text-sm text-muted-foreground">
          Thêm một người ra quyết định mà bạn đang theo dõi.
        </p>
      </div>

      <Card className="p-6">
        <ContactForm mode="create" companies={companies} />
      </Card>
    </div>
  );
}
