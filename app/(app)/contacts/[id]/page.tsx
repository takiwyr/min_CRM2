import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building2,
  Cake,
  ChevronLeft,
  ExternalLink,
  Linkedin,
  Mail,
  Pencil,
  Phone,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getContactById, listCompaniesForPicker } from "@/lib/data/contacts";
import { listContactsForPicker } from "@/lib/data/interactions";
import { DecisionRoleBadge } from "@/components/contacts/decision-role-badge";
import { CompanyStatusBadge } from "@/components/companies/status-badge";
import { TagPill } from "@/components/tags/tag-pill";
import { ContactArchiveButton } from "@/components/contacts/archive-button";
import { LogInteractionButton } from "@/components/interactions/log-interaction-button";
import { ReminderButton } from "@/components/reminders/reminder-button";
import { formatRelative, getInitials } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

const INTERACTION_TYPE_LABEL: Record<string, string> = {
  CALL: "Call",
  EMAIL: "Email",
  MEETING: "Meeting",
  NOTE: "Note",
  MESSAGE: "Message",
  EVENT: "Event",
};

function formatDate(d: Date | null | undefined) {
  if (!d) return null;
  return d.toISOString().slice(0, 10);
}

export default async function ContactDetailPage({ params }: PageProps) {
  const { id } = await params;
  const contact = await getContactById(id);
  if (!contact) notFound();

  const [pickerContacts, pickerCompanies] = await Promise.all([
    listContactsForPicker(),
    listCompaniesForPicker(),
  ]);
  const primaryCompanyId = contact.companyLinks.find((l) => l.isPrimary)?.company.id;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/contacts"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Liên hệ
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Avatar className="h-12 w-12">
            <AvatarFallback>
              {getInitials(contact.firstName, contact.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {contact.lastName} {contact.firstName}
              </h1>
              <DecisionRoleBadge role={contact.decisionRole} />
              {contact.archivedAt && (
                <Badge variant="secondary">Đã lưu trữ</Badge>
              )}
            </div>
            {contact.title && (
              <p className="text-sm text-muted-foreground">{contact.title}</p>
            )}
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {contact.email}
                </a>
              )}
              {contact.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {contact.phone}
                </a>
              )}
              {contact.linkedinUrl && (
                <a
                  href={contact.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {contact.birthday && (
                <span className="inline-flex items-center gap-1">
                  <Cake className="h-3.5 w-3.5" />
                  {formatDate(contact.birthday)}
                </span>
              )}
            </div>
            {contact.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {contact.tags.map((t) => (
                  <TagPill key={t.id} name={t.name} color={t.color} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/contacts/${contact.id}/edit`}>
              <Pencil className="h-4 w-4" />
              Sửa
            </Link>
          </Button>
          <ContactArchiveButton
            contactId={contact.id}
            archived={!!contact.archivedAt}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Công ty liên kết</CardTitle>
            </CardHeader>
            <CardContent>
              {contact.companyLinks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa liên kết với công ty nào.
                </p>
              ) : (
                <ul className="divide-y">
                  {contact.companyLinks.map((link) => (
                    <li
                      key={link.company.id}
                      className="flex items-center gap-3 py-2"
                    >
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/companies/${link.company.id}`}
                          className="block truncate font-medium hover:underline"
                        >
                          {link.company.name}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {[
                            link.roleAtCo,
                            link.company.industry,
                            link.startDate
                              ? `Từ ${formatDate(link.startDate)}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CompanyStatusBadge status={link.company.status} />
                        {link.isPrimary && (
                          <Star
                            className="h-4 w-4 fill-yellow-400 text-yellow-500"
                            aria-label="Công ty chính"
                          />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle>Timeline tương tác</CardTitle>
              <LogInteractionButton
                contacts={pickerContacts}
                companies={pickerCompanies}
                defaultContactId={contact.id}
                defaultCompanyId={primaryCompanyId}
                variant="outline"
                size="sm"
                label="Ghi log"
              />
            </CardHeader>
            <CardContent>
              {contact.interactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có tương tác nào được ghi log.
                </p>
              ) : (
                <ol className="space-y-3">
                  {contact.interactions.map((it) => (
                    <li
                      key={it.id}
                      className="rounded-md border bg-muted/20 p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {INTERACTION_TYPE_LABEL[it.type] ?? it.type}
                        </Badge>
                        <span className="font-medium">{it.subject}</span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {formatRelative(it.occurredAt)}
                        </span>
                      </div>
                      {it.summary && (
                        <p className="mt-1 line-clamp-3 text-muted-foreground">
                          {it.summary}
                        </p>
                      )}
                      {it.company && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          tại{" "}
                          <Link
                            href={`/companies/${it.company.id}`}
                            className="hover:underline"
                          >
                            {it.company.name}
                          </Link>
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ghi chú</CardTitle>
            </CardHeader>
            <CardContent>
              {contact.notes ? (
                <pre className="whitespace-pre-wrap break-words font-sans text-sm">
                  {contact.notes}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">Chưa có ghi chú.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle>Nhắc nhở mở</CardTitle>
              <ReminderButton
                contacts={pickerContacts}
                companies={pickerCompanies}
                defaultContactId={contact.id}
                defaultCompanyId={primaryCompanyId}
                variant="outline"
                size="sm"
                label="Tạo"
              />
            </CardHeader>
            <CardContent>
              {contact.reminders.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có nhắc nhở mở.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {contact.reminders.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-start gap-2 rounded-md border p-2"
                    >
                      <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{r.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Đến hạn {formatRelative(r.dueDate)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hồ sơ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Tạo:</span>{" "}
                {formatRelative(contact.createdAt)}
              </p>
              <p>
                <span className="text-muted-foreground">Cập nhật:</span>{" "}
                {formatRelative(contact.updatedAt)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
