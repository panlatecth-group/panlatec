-- Private internal RFQ reporting. Both views enforce invoker permissions and RLS.
create or replace view public.rfq_dashboard_summary
with (security_invoker = true)
as
select
  count(*)::bigint as total_rfqs,
  count(*) filter (where received_at >= date_trunc('month', now()))::bigint as this_month_rfqs,
  count(*) filter (where quotation_status = 'New')::bigint as new_rfqs,
  count(*) filter (where quotation_status = 'Reviewing')::bigint as reviewing_rfqs,
  count(*) filter (where quotation_status = 'Quoted')::bigint as quoted_rfqs,
  count(*) filter (where quotation_status = 'Won')::bigint as won_rfqs,
  count(*) filter (where quotation_status = 'Lost')::bigint as lost_rfqs,
  count(*) filter (where quotation_status = 'Closed')::bigint as closed_rfqs,
  count(*) filter (where email_status = 'Pending')::bigint as pending_emails,
  count(*) filter (where email_status = 'Failed')::bigint as failed_emails,
  count(*) filter (where follow_up_date < (now() at time zone 'Asia/Bangkok')::date
    and quotation_status not in ('Won','Lost','Closed'))::bigint as overdue_followups,
  coalesce(sum(quoted_amount_thb) filter (where quotation_status = 'Won'),0)::numeric(14,2) as won_value_thb,
  round(100.0 * count(*) filter (where quotation_status = 'Won')
    / nullif(count(*) filter (where quotation_status in ('Won','Lost')),0),1) as win_rate_percent
from public.rfq_requests;

create or replace view public.rfq_monthly_summary
with (security_invoker = true)
as
select
  date_trunc('month', received_at at time zone 'Asia/Bangkok')::date as month_th,
  count(*)::bigint as requests,
  count(*) filter (where quotation_status = 'Won')::bigint as won,
  count(*) filter (where quotation_status = 'Lost')::bigint as lost,
  coalesce(sum(quoted_amount_thb) filter (where quotation_status = 'Won'),0)::numeric(14,2) as won_value_thb
from public.rfq_requests
group by 1;

revoke all on public.rfq_dashboard_summary from public, anon, authenticated;
revoke all on public.rfq_monthly_summary from public, anon, authenticated;
grant select on public.rfq_dashboard_summary to service_role;
grant select on public.rfq_monthly_summary to service_role;
