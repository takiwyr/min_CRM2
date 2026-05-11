import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ContactForm } from "@/components/contacts/contact-form";
import { getContactById, listCompaniesForPicker } from "@/lib/data/contacts";

interface PageProps {
  params: Promise<{ id: string }>;
}

function toIsoDate(d: Date | null | undefined): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export default async function EditContactPage({ params }: PageProps) {
  const { id } = await params;
  const [contact, companies] = await Promise.all([
    getContactById(id),
    listCompaniesForPicker(),
  ]);
  if (!contact) notFound();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/contacts/${contact.id}`}>
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Chỉnh sửa liên hệ
        </h1>
        <p className="text-sm text-muted-foreground">
          {contact.lastName} {contact.firstName}
        </p>
      </div>

      <Card className="p-6">
        <ContactForm
          mode="edit"
          contactId={contact.id}
          companies={companies}
          initial={{
            firstName: contact.firstName,
            lastName: contact.lastName,
            title: contact.title,
            decisionRole: contact.decisionRole,
            email: contact.email,
            phone: contact.phone,
            linkedinUrl: contact.linkedinUrl,
            birthday: toIsoDate(contact.birthday),
            notes: contact.notes,
            tags: contact.tags,
            companyLinks: contact.companyLinks.map((l) => ({
              companyId: l.company.id,
              isPrimary: l.isPrimary,
              roleAtCo: l.roleAtCo,
              startDate: toIsoDate(l.startDate),
            })),
          }}
        />
      </Card>
    </div>
  );
}
