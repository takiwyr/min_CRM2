import Link from "next/link";
import { Upload } from "lucide-react";
import { auth } from "@/auth";
import { listTags } from "@/lib/actions/tags";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TagManager } from "@/components/tags/tag-manager";
import { ProfileForm } from "@/components/settings/profile-form";
import { PasswordForm } from "@/components/settings/password-form";
import {
  SettingsTabs,
  type SettingsTab,
} from "@/components/settings/settings-tabs";

interface PageProps {
  searchParams: Promise<{ tab?: string }>;
}

const VALID_TABS: SettingsTab[] = ["profile", "security", "tags"];

export default async function SettingsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const tab: SettingsTab = VALID_TABS.includes(sp.tab as SettingsTab)
    ? (sp.tab as SettingsTab)
    : "profile";

  const session = await auth();
  const tags = tab === "tags" ? await listTags() : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cài đặt</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý hồ sơ, bảo mật và tags.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/settings/import">
            <Upload className="h-4 w-4" />
            Import CSV
          </Link>
        </Button>
      </div>

      <SettingsTabs active={tab} />

      {tab === "profile" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hồ sơ</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm
              initialName={session?.user?.name ?? ""}
              email={session?.user?.email ?? ""}
            />
          </CardContent>
        </Card>
      )}

      {tab === "security" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Đổi mật khẩu</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
      )}

      {tab === "tags" && <TagManager initialTags={tags} />}
    </div>
  );
}
