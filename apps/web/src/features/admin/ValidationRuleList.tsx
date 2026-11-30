import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { VALIDATION_STYLE } from "@/features/admin/adminData"
import {
  formatValidationDetail,
  type ValidationRuleItem,
  type ValidationRuleStatus,
} from "@/features/data/dataTransparencyData"
import { cn } from "@/lib/utils"

function RuleStatusBadge({ status }: { status: ValidationRuleStatus }) {
  const style = VALIDATION_STYLE[status]
  if (status === "lulus") {
    return (
      <Badge className={style.badgeClass} variant="outline">
        <CheckCircle2 aria-hidden="true" className="size-3" />
        {style.label}
      </Badge>
    )
  }
  if (status === "peringatan") {
    return (
      <Badge className={style.badgeClass} variant="outline">
        <AlertTriangle aria-hidden="true" className="size-3" />
        {style.label}
      </Badge>
    )
  }
  return (
    <Badge className={style.badgeClass} variant="outline">
      <XCircle aria-hidden="true" className="size-3" />
      {style.label}
    </Badge>
  )
}

/** Daftar aturan validasi dataset dengan lencana status dan detail pasangan nilai. */
export function ValidationRuleList({
  rules,
  className,
  itemClassName = "space-y-2 p-4",
  titleClassName = "font-medium",
  detailsClassName = "grid gap-1.5 rounded-lg bg-muted/40 p-2.5 text-xs sm:grid-cols-2",
}: {
  rules: ValidationRuleItem[]
  className?: string
  itemClassName?: string
  titleClassName?: string
  detailsClassName?: string
}) {
  return (
    <div className={cn("divide-y rounded-xl border", className)}>
      {rules.map((rule) => {
        const formatted = formatValidationDetail(rule)
        return (
          <div className={itemClassName} key={rule.kode}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className={titleClassName}>{rule.label}</p>
                <p className="font-mono text-xs text-muted-foreground">{rule.kode}</p>
              </div>
              <RuleStatusBadge status={rule.status} />
            </div>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
              {formatted.summary}
            </p>
            {formatted.rows.length > 0 ? (
              <dl className={detailsClassName}>
                {formatted.rows.map((row) => (
                  <div className="flex min-w-0 justify-between gap-2" key={row.label}>
                    <dt className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">
                      {row.label}
                    </dt>
                    <dd
                      className={cn(
                        "min-w-0 text-right tabular-nums [overflow-wrap:anywhere]",
                        row.mono ? "font-mono" : "font-medium",
                      )}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
