# ---------------------------------------------------------------------------
# Cost drift tripwire (#313, Oct 2026 cost program spec #312).
#
# The org has 18 operational alarms and had ZERO cost alarms — the gross
# run-rate drifted +$112/mo in three weeks (Sep-Oct 2026) with nothing
# paging. This budget closes that gap: both actual and forecast monthly
# spend page the SAME confirmed email inbox as every ops alarm (the D7
# alerts SNS topic).
#
# Numbers: CURRENT LIMIT $650 (2026-12-14, cost-400 Phase 2). STEPPED DOWN
# from the original $1,200 after phases 0-1 landed and were measured (prod
# ~$565/mo actual, 2026-12-04..06): a tripwire has to sit near the real
# run-rate to catch drift, and $1,200 would have been more than 2x it.
# $650 is ~15% above the measured number. Lower it again once the Phase 2/3
# levers land and Cost Explorer confirms them (CE lags 24-48h). The step was
# first applied out-of-band (aws budgets update-budget) and is recorded here
# so the next apply does not revert it.
# History: pre-program prod-account run-rate was $1,583/mo gross
# (RECORD_TYPE=Usage, credits excluded); the Oct program targeted ~$855/mo.
# The cost_types block below is what makes this a GROSS tripwire: credits
# and refunds are excluded from the tracked spend, matching the CE
# RECORD_TYPE=Usage measurement seam.
# ---------------------------------------------------------------------------

resource "aws_budgets_budget" "gross_monthly" {
  # (No `description` argument on this resource in provider v6; the context
  # lives in the header comment above + the tags.)
  name = "${local.name_prefix}-gross-monthly-cost"

  budget_type  = "COST"
  limit_amount = "650"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  # GROSS spend, not net (review catch on PR #314): AWS Budgets defaults
  # include_credit/include_refund to TRUE, and this org's promotional
  # credits have historically offset ~100% of usage — with the defaults the
  # ACTUAL>100% notification would never fire while credits last, defeating
  # the tripwire. Exclude the credit/refund lines so the budget tracks the
  # same gross number the cost program manages.
  cost_types {
    include_credit = false
    include_refund = false
  }

  notification {
    notification_type         = "ACTUAL"
    comparison_operator       = "GREATER_THAN"
    threshold                 = 100
    threshold_type            = "PERCENTAGE"
    subscriber_sns_topic_arns = [aws_sns_topic.alerts.arn]
  }

  notification {
    notification_type         = "FORECASTED"
    comparison_operator       = "GREATER_THAN"
    threshold                 = 100
    threshold_type            = "PERCENTAGE"
    subscriber_sns_topic_arns = [aws_sns_topic.alerts.arn]
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-gross-monthly-cost"
  })
}
