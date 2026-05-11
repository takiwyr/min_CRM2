import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  DECISION_ROLE_LABEL,
  type DecisionRoleValue,
} from "@/lib/schemas/contact";

const VARIANT: Record<DecisionRoleValue, BadgeProps["variant"]> = {
  DECISION_MAKER: "default",
  CHAMPION: "success",
  INFLUENCER: "secondary",
  GATEKEEPER: "warning",
  USER: "outline",
};

export function DecisionRoleBadge({
  role,
}: {
  role: DecisionRoleValue | null | undefined;
}) {
  if (!role) return null;
  return (
    <Badge variant={VARIANT[role]} className="text-[10px]">
      {DECISION_ROLE_LABEL[role]}
    </Badge>
  );
}
