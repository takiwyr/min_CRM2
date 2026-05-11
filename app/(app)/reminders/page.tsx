import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getReminderBuckets, listReminders } from "@/lib/data/reminders";
import { listContactsForPicker } from "@/lib/data/interactions";
import { listCompaniesForPicker } from "@/lib/data/contacts";
import { ReminderCard } from "@/components/reminders/reminder-card";
import { ReminderButton } from "@/components/reminders/reminder-button";

interface PageProps {
  searchParams: Promise<{
    show?: string;
  }>;
}

export default async function RemindersPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const showCompleted = sp.show === "completed";

  const [{ overdue, today, upcoming }, completedList, contacts, companies] =
    await Promise.all([
      getReminderBuckets(),
      showCompleted
        ? listReminders({ bucket: "completed", pageSize: 50 })
        : Promise.resolve({ items: [], total: 0 }),
      listContactsForPicker(),
      listCompaniesForPicker(),
    ]);

  const totalOpen = overdue.length + today.length + upcoming.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Nhắc nhở</h1>
          <p className="text-sm text-muted-foreground">
            {totalOpen} nhắc nhở đang mở.
          </p>
        </div>
        <ReminderButton contacts={contacts} companies={companies} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">Trễ hạn</CardTitle>
            <Badge
              variant={overdue.length > 0 ? "destructive" : "secondary"}
              className="text-[10px]"
            >
              {overdue.length}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {overdue.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Không có nhắc nhở trễ hạn. Tốt lắm!
              </p>
            ) : (
              overdue.map((r) => (
                <ReminderCard
                  key={r.id}
                  item={r}
                  variant="overdue"
                  contacts={contacts}
                  companies={companies}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">Hôm nay</CardTitle>
            <Badge variant="secondary" className="text-[10px]">
              {today.length}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {today.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Không có nhắc nhở cho hôm nay.
              </p>
            ) : (
              today.map((r) => (
                <ReminderCard
                  key={r.id}
                  item={r}
                  variant="today"
                  contacts={contacts}
                  companies={companies}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">Sắp tới</CardTitle>
            <Badge variant="secondary" className="text-[10px]">
              {upcoming.length}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Chưa lên lịch gì cho thời gian tới.
              </p>
            ) : (
              upcoming.map((r) => (
                <ReminderCard
                  key={r.id}
                  item={r}
                  variant="upcoming"
                  contacts={contacts}
                  companies={companies}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="pt-4">
        {showCompleted ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base">Đã hoàn tất gần đây</CardTitle>
              <a
                href="/reminders"
                className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                Ẩn
              </a>
            </CardHeader>
            <CardContent className="space-y-2">
              {completedList.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có nhắc nhở đã hoàn tất.
                </p>
              ) : (
                completedList.items.map((r) => (
                  <ReminderCard
                    key={r.id}
                    item={r}
                    variant="completed"
                    contacts={contacts}
                    companies={companies}
                  />
                ))
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="text-center">
            <a
              href="/reminders?show=completed"
              className="text-sm text-muted-foreground hover:text-foreground hover:underline"
            >
              Hiện nhắc nhở đã hoàn tất
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
