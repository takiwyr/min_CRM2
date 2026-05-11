import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  COMPANY_STATUS_LABEL,
  type CompanyStatusValue,
} from "@/lib/schemas/company";

const VARIANT: Record<CompanyStatusValue, BadgeProps["variant"]> = {
  ACTIVE: "success",
  PROSPECT: "default",
  DORMANT: "warning",
  LOST: "secondary",
};

export function CompanyStatusBadge({ status }: { status: CompanyStatusValue }) {
  return (
    <Badge variant={VARIANT[status]}>{COMPANY_STATUS_LABEL[status]}</Badge>
  );
}
