import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Cake,
  Calendar,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  Users,
} from "lucide-react";
import { auth } from "@/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getDashboardStats,
  getRecentInteractions,
  getNeedsAttentionCompanies,
  getUpcomingBirthdays,
  getContactsToContactToday,
} from "@/lib/data/dashboard";
import { getReminderBuckets } from "@/lib/data/reminders";
import { listContactsForPicker } from "@/lib/data/interactions";
import { listCompaniesForPicker } from "@/lib/data/contacts";
import { ReminderCard } from "@/components/reminders/reminder-card";
import { LogInteractionButton } from "@/components/interactions/log-interaction-button";
import { ReminderButton } from "@/components/reminders/reminder-button";
import { CompanyStatusBadge } from "@/components/companies/status-badge";
import { INTERACTION_TYPE_LABEL } from "@/lib/schemas/interaction";
import { formatRelative } from "@/lib/utils";

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Calendar,
  NOTE: FileText,
  MESSAGE: MessageSquare,
  EVENT: CalendarDays,
};

export default async function DashboardPage() {
  const session = await auth();
  const name = session?.user?.name ?? session?.user?.email ?? "";
  const firstName = name.split(" ")[0] || name;

  const [
    stats,
    recent,
    needsAttention,
    birthdays,
    { overdue, today },
    contactsToday,
    contacts,
    companies,
  ] = await Promise.all([
    getDashboardStats(),
    getRecentInteractions(6),
    getNeedsAttentionCompanies(5),
    getUpcomingBirthdays(5),
    getReminderBuckets(),
    getContactsToContactToday(5),
    listContactsForPicker(),
    listCompaniesForPicker(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Chào, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Bộ nhớ quan hệ kinh doanh của bạn.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ReminderButton
            contacts={contacts}
            companies={companies}
            variant="outline"
            label="Nhắc nhở"
          />
          <LogInteractionButton
            contacts={contacts}
            companies={companies}
            label="Ghi log"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Doanh nghiệp"
          value={stats.activeCompanies}
          icon={Building2}
          href="/companies"
        />
        <StatCard
          title="Liên hệ"
          value={stats.activeContacts}
          icon={Users}
          href="/contacts"
        />
        <StatCard
          title="Tương tác (7 ngày)"
          value={stats.interactionsLast7}
          icon={MessageCircle}
          href="/interactions"
        />
        <StatCard
          title="Nhắc nhở trễ hạn"
          value={stats.overdueReminders}
          icon={AlertTriangle}
          tone={stats.overdueReminders > 0 ? "destructive" : "default"}
          href="/reminders"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base">Cần chú ý hôm nay</CardTitle>
              <Link
                href="/reminders"
                className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                Xem tất cả
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {overdue.length === 0 && today.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có việc gấp hôm nay. Hãy tận hưởng ngày mới!
                </p>
              ) : (
                <>
                  {overdue.slice(0, 5).map((r) => (
                    <ReminderCard
                      key={r.id}
                      item={r}
                      variant="overdue"
                      contacts={contacts}
                      companies={companies}
                    />
                  ))}
                  {today.slice(0, 5).map((r) => (
                    <ReminderCard
                      key={r.id}
                      item={r}
                      variant="today"
                      contacts={contacts}
                      companies={companies}
                    />
                  ))}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base">Tương tác gần đây</CardTitle>
              <Link
                href="/interactions"
                className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                Xem tất cả
              </Link>
            </CardHeader>
            <CardContent>
              {recent.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có tương tác nào. Ghi log cuộc gọi/email đầu tiên.
                </p>
              ) : (
                <ul className="divide-y">
                  {recent.map((it) => {
                    const Icon = TYPE_ICON[it.type] ?? MessageCircle;
                    return (
                      <li
                        key={it.id}
                        className="flex items-start gap-3 py-2 text-sm"
                      >
                        <div className="mt-0.5 rounded-md bg-muted/50 p-1.5">
                          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant="outline"
                              className="text-[10px]"
                            >
                              {INTERACTION_TYPE_LABEL[it.type as keyof typeof INTERACTION_TYPE_LABEL]}
                            </Badge>
                            <Link
                              href="/interactions"
                              className="truncate font-medium hover:underline"
                            >
                              {it.subject}
                            </Link>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {[
                              it.contact
                                ? `${it.contact.lastName} ${it.contact.firstName}`
                                : null,
                              it.company?.name,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {formatRelative(it.occurredAt)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <PhoneCall className="h-4 w-4 text-primary" />
                Liên hệ cần gọi hôm nay
              </CardTitle>
              <Link
                href="/reminders"
                className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                Xem tất cả
              </Link>
            </CardHeader>
            <CardContent>
              {contactsToday.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có liên hệ nào cần gọi hôm nay.
                </p>
              ) : (
                <ul className="divide-y">
                  {contactsToday.map((c) => (
                    <li key={c.id} className="py-2 text-sm">
                      <Link
                        href={`/contacts/${c.id}`}
                        className="flex items-center gap-2 hover:underline"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium">
                              {c.lastName} {c.firstName}
                            </span>
                            {c.reminderCount > 1 && (
                              <Badge
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {c.reminderCount}
                              </Badge>
                            )}
                          </div>
                          {(c.title || c.primaryCompany) && (
                            <p className="truncate text-xs text-muted-foreground">
                              {[c.title, c.primaryCompany?.name]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Cần ưu tiên liên hệ</CardTitle>
            </CardHeader>
            <CardContent>
              {needsAttention.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Tất cả doanh nghiệp đều có tương tác gần đây.
                </p>
              ) : (
                <ul className="divide-y">
                  {needsAttention.map((co) => (
                    <li key={co.id} className="py-2 text-sm">
                      <Link
                        href={`/companies/${co.id}`}
                        className="flex items-center gap-2 hover:underline"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium">
                              {co.name}
                            </span>
                            <CompanyStatusBadge status={co.status} />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {co.lastInteractionAt
                              ? `Lần cuối ${formatRelative(co.lastInteractionAt)}`
                              : "Chưa có tương tác"}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Cake className="h-4 w-4 text-pink-500" />
                Sinh nhật sắp tới
              </CardTitle>
            </CardHeader>
            <CardContent>
              {birthdays.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Không có sinh nhật trong 30 ngày tới.
                </p>
              ) : (
                <ul className="divide-y">
                  {birthdays.map((c) => (
                    <li key={c.id} className="py-2 text-sm">
                      <Link
                        href={`/contacts/${c.id}`}
                        className="flex items-center gap-2 hover:underline"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {c.lastName} {c.firstName}
                          </p>
                          {c.title && (
                            <p className="truncate text-xs text-muted-foreground">
                              {c.title}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {c.daysUntil === 0
                            ? "Hôm nay"
                            : c.daysUntil === 1
                            ? "Ngày mai"
                            : `${c.daysUntil} ngày`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Phím tắt</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Tìm kiếm</span>
                <kbd className="rounded border bg-muted px-1.5 text-xs">⌘K</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Doanh nghiệp</span>
                <kbd className="rounded border bg-muted px-1.5 text-xs">g d</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Liên hệ</span>
                <kbd className="rounded border bg-muted px-1.5 text-xs">g c</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Đóng dialog</span>
                <kbd className="rounded border bg-muted px-1.5 text-xs">Esc</kbd>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "destructive";
  href?: string;
}

function StatCard({ title, value, icon: Icon, tone = "default", href }: StatCardProps) {
  const inner = (
    <Card
      className={
        tone === "destructive" && value > 0
          ? "border-destructive/40 bg-destructive/5"
          : undefined
      }
    >
      <CardContent className="flex items-start justify-between gap-3 pt-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {title}
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
        </div>
        <div
          className={
            tone === "destructive" && value > 0
              ? "rounded-md bg-destructive/10 p-2 text-destructive"
              : "rounded-md bg-muted/50 p-2 text-muted-foreground"
          }
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
  return href ? (
    <Link href={href} className="block transition-opacity hover:opacity-90">
      {inner}
    </Link>
  ) : (
    inner
  );
}
