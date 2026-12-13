BEGIN;

-- Allow redo and the existing Power Play event type.
ALTER TABLE public.innings_events
DROP CONSTRAINT innings_events_type_check;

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
        'undo',
        'redo'
    )
);

-- Both undo and redo events reference the original event.
ALTER TABLE public.innings_events
DROP CONSTRAINT innings_events_undo_link_check;

ALTER TABLE public.innings_events
ADD CONSTRAINT innings_events_undo_link_check
CHECK (
    (
        event_type IN ('undo', 'redo')
        AND undoes_event_id IS NOT NULL
    )
    OR
    (
        event_type NOT IN ('undo', 'redo')
        AND undoes_event_id IS NULL
    )
);

-- Allow repeated undo/redo cycles on the same original event.
DROP INDEX IF EXISTS public.uq_innings_events_undo_target;

-- Add redo to the permanent audit log.
ALTER TABLE public.score_audit_logs
DROP CONSTRAINT score_audit_logs_action_check;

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
        'undo_score_event',
        'redo_score_event'
    )
);

COMMIT;