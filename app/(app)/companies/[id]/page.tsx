import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building2,
  ChevronLeft,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getCompanyById } from "@/lib/data/companies";
import { listCompaniesForPicker } from "@/lib/data/contacts";
import { listContactsForPicker } from "@/lib/data/interactions";
import { CompanyStatusBadge } from "@/components/companies/status-badge";
import { TagPill } from "@/components/tags/tag-pill";
import { ArchiveButton } from "@/components/companies/archive-button";
import { LogInteractionButton } from "@/components/interactions/log-interaction-button";
import { ReminderButton } from "@/components/reminders/reminder-button";
import { formatRelative, getInitials } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

const DECISION_ROLE_LABEL: Record<string, string> = {
  DECISION_MAKER: "Decision Maker",
  INFLUENCER: "Influencer",
  CHAMPION: "Champion",
  GATEKEEPER: "Gatekeeper",
  USER: "User",
};

const INTERACTION_TYPE_LABEL: Record<string, string> = {
  CALL: "Call",
  EMAIL: "Email",
  MEETING: "Meeting",
  NOTE: "Note",
  MESSAGE: "Message",
  EVENT: "Event",
};

export default async function CompanyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const company = await getCompanyById(id);
  if (!company) notFound();

  const [pickerContacts, pickerCompanies] = await Promise.all([
    listContactsForPicker(),
    listCompaniesForPicker(),
  ]);

  const decisionMakers = [...company.contactLinks].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return `${a.contact.lastName}${a.contact.firstName}`.localeCompare(
      `${b.contact.lastName}${b.contact.firstName}`
    );
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/companies"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Doanh nghiệp
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {company.name}
            </h1>
            <CompanyStatusBadge status={company.status} />
            {company.archivedAt && <Badge variant="secondary">Đã lưu trữ</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {company.industry && (
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {company.industry}
              </span>
            )}
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {company.website.replace(/^https?:\/\//, "")}
              </a>
            )}
            {company.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                {company.phone}
              </span>
            )}
            {company.address && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {company.address}
              </span>
            )}
          </div>
          {company.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {company.tags.map((t) => (
                <TagPill key={t.id} name={t.name} color={t.color} />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/companies/${company.id}/edit`}>
              <Pencil className="h-4 w-4" />
              Sửa
            </Link>
          </Button>
          <ArchiveButton companyId={company.id} archived={!!company.archivedAt} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Decision-makers</CardTitle>
            </CardHeader>
            <CardContent>
              {decisionMakers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có liên hệ nào. Thêm decision-maker từ trang Contacts.
                </p>
              ) : (
                <ul className="divide-y">
                  {decisionMakers.map((link) => (
                    <li
                      key={link.contact.id}
                      className="flex items-center gap-3 py-2"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {getInitials(
                            link.contact.firstName,
                            link.contact.lastName
                          )}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/contacts/${link.contact.id}`}
                          className="block truncate font-medium hover:underline"
                        >
                          {link.contact.firstName} {link.contact.lastName}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {[link.roleAtCo ?? link.contact.title, link.contact.email]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {link.contact.decisionRole && (
                          <Badge variant="outline" className="text-[10px]">
                            {DECISION_ROLE_LABEL[link.contact.decisionRole]}
                          </Badge>
                        )}
                        {link.isPrimary && (
                          <Star
                            className="h-4 w-4 fill-yellow-400 text-yellow-500"
                            aria-label="Primary"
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
                defaultCompanyId={company.id}
                variant="outline"
                size="sm"
                label="Ghi log"
              />
            </CardHeader>
            <CardContent>
              {company.interactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có tương tác nào được ghi log.
                </p>
              ) : (
                <ol className="space-y-3">
                  {company.interactions.map((it) => (
                    <li
                      key={it.id}
                      className="rounded-md border bg-muted/20 p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {INTERACTION_TYPE_LABEL[it.type]}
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
                      {it.contact && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          với {it.contact.firstName} {it.contact.lastName}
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
              {company.notes ? (
                <pre className="whitespace-pre-wrap break-words font-sans text-sm">
                  {company.notes}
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
                defaultCompanyId={company.id}
                variant="outline"
                size="sm"
                label="Tạo"
              />
            </CardHeader>
            <CardContent>
              {company.reminders.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có nhắc nhở mở.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {company.reminders.map((r) => (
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
                {formatRelative(company.createdAt)}
              </p>
              <p>
                <span className="text-muted-foreground">Cập nhật:</span>{" "}
                {formatRelative(company.updatedAt)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
