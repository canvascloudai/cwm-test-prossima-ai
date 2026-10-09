# ---------------------------------------------------------------------------
# Cost drift tripwire (#313, Oct 2026 cost program spec #312).
#
# The org has 18 operational alarms and had ZERO cost alarms — the gross
# run-rate drifted +$112/mo in three weeks (Sep-Oct 2026) with nothing
# paging. This budget closes that gap: both actual and forecast monthly
# spend page the SAME confirmed email inbox as every ops alarm (the D7
# alerts SNS topic).
#
# Numbers: pre-program prod-account run-rate was $1,583/mo gross
# (RECORD_TYPE=Usage, credits excluded); the program targets ~$855/mo.
# $1,200 sits ~40% above target — high enough never to cry wolf at normal
# month-to-month noise, low enough to catch drift LONG before it compounds.
# Includes TAX/credit-free gross cost (budget_type COST tracks blended
# spend; promotional credits appear as a separate line and do not reduce
# the COST budget's spend signal).
# ---------------------------------------------------------------------------

resource "aws_budgets_budget" "gross_monthly" {
  name        = "${local.name_prefix}-gross-monthly-cost"
  description = "Gross monthly AWS spend (actual + forecast) — pages the alerts inbox; managed by Terraform (cost program #312/#313)"

  budget_type  = "COST"
  limit_amount = "1200"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    notification_type          = "ACTUAL"
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    subscriber_sns_topic_arns  = [aws_sns_topic.alerts.arn]
  }

  notification {
    notification_type          = "FORECASTED"
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    subscriber_sns_topic_arns  = [aws_sns_topic.alerts.arn]
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-gross-monthly-cost"
  })
}
