BEGIN;

-- 1. Allow negative innings totals for Power Play wicket penalties.
ALTER TABLE public.innings
DROP CONSTRAINT IF EXISTS innings_total_runs_check;

-- 2. Allow Power Play activation in innings event history.
ALTER TABLE public.innings_events
DROP CONSTRAINT IF EXISTS innings_events_type_check;

ALTER TABLE public.innings_events
ADD CONSTRAINT innings_events_type_check
CHECK (
    event_type IN (
        'delivery',
        'change_bowler',
        'change_batter',
        'swap_ends',
        'start_innings',
        'complete_innings',
        'complete_match',
        'declare_result',
        'select_award',
        'activate_power_play',
        'undo'
    )
);

-- 3. Allow Power Play activation in scoring audit logs.
ALTER TABLE public.score_audit_logs
DROP CONSTRAINT IF EXISTS score_audit_logs_action_check;

ALTER TABLE public.score_audit_logs
ADD CONSTRAINT score_audit_logs_action_check
CHECK (
    action IN (
        'create',
        'update',
        'start_innings',
        'record_delivery',
        'change_bowler',
        'change_batter',
        'swap_ends',
        'complete_innings',
        'complete_match',
        'declare_result',
        'select_award',
        'activate_power_play',
        'undo_score_event'
    )
);

COMMIT;