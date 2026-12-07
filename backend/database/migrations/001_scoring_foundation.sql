BEGIN;

-- =========================================================
-- 1. DELIVERIES
-- One record for every delivery bowled.
-- =========================================================

CREATE TABLE public.deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    innings_id UUID NOT NULL
        REFERENCES public.innings(id) ON DELETE RESTRICT,

    delivery_number BIGINT NOT NULL,
    over_number INTEGER NOT NULL,
    ball_in_over SMALLINT NOT NULL,

    striker_id UUID NOT NULL
        REFERENCES public.players(id) ON DELETE RESTRICT,

    non_striker_id UUID NOT NULL
        REFERENCES public.players(id) ON DELETE RESTRICT,

    bowler_id UUID NOT NULL
        REFERENCES public.players(id) ON DELETE RESTRICT,

    batter_runs SMALLINT NOT NULL DEFAULT 0,

    byes SMALLINT NOT NULL DEFAULT 0,
    leg_byes SMALLINT NOT NULL DEFAULT 0,
    wides SMALLINT NOT NULL DEFAULT 0,
    no_balls SMALLINT NOT NULL DEFAULT 0,
    penalty_runs SMALLINT NOT NULL DEFAULT 0,

    total_runs INTEGER GENERATED ALWAYS AS (
        batter_runs
        + byes
        + leg_byes
        + wides
        + no_balls
        + penalty_runs
    ) STORED,

    bowler_runs_conceded INTEGER GENERATED ALWAYS AS (
        batter_runs + wides + no_balls
    ) STORED,

    is_legal_delivery BOOLEAN NOT NULL DEFAULT TRUE,
    counts_as_ball_faced BOOLEAN NOT NULL DEFAULT TRUE,

    dismissal_type VARCHAR(30),

    dismissed_player_id UUID
        REFERENCES public.players(id) ON DELETE RESTRICT,

    fielder_id UUID
        REFERENCES public.players(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT deliveries_number_positive
        CHECK (delivery_number > 0),

    CONSTRAINT deliveries_over_positive
        CHECK (over_number > 0),

    CONSTRAINT deliveries_ball_position_check
        CHECK (ball_in_over BETWEEN 1 AND 6),

    CONSTRAINT deliveries_distinct_batters
        CHECK (striker_id <> non_striker_id),

    CONSTRAINT deliveries_bowler_distinct
        CHECK (
            bowler_id <> striker_id
            AND bowler_id <> non_striker_id
        ),

    CONSTRAINT deliveries_runs_nonnegative
        CHECK (
            batter_runs >= 0
            AND byes >= 0
            AND leg_byes >= 0
            AND wides >= 0
            AND no_balls >= 0
            AND penalty_runs >= 0
        ),

    CONSTRAINT deliveries_extras_combination_check
        CHECK (
            (wides = 0 OR (
                byes = 0
                AND leg_byes = 0
                AND no_balls = 0
                AND batter_runs = 0
            ))
            AND NOT (byes > 0 AND leg_byes > 0)
        ),

    CONSTRAINT deliveries_illegal_extras_check
        CHECK (
            (wides = 0 AND no_balls = 0)
            OR is_legal_delivery = FALSE
        ),

    CONSTRAINT deliveries_wide_ball_faced_check
        CHECK (
            wides = 0 OR counts_as_ball_faced = FALSE
        ),

    CONSTRAINT deliveries_no_ball_faced_check
        CHECK (
            no_balls = 0 OR counts_as_ball_faced = TRUE
        ),

    CONSTRAINT deliveries_dismissal_type_check
        CHECK (
            dismissal_type IS NULL
            OR dismissal_type IN (
                'bowled',
                'caught',
                'lbw',
                'run_out',
                'stumped',
                'hit_wicket',
                'retired_hurt',
                'retired_out',
                'obstructing_field',
                'hit_ball_twice',
                'timed_out'
            )
        ),

    CONSTRAINT deliveries_dismissed_player_check
        CHECK (
            (dismissal_type IS NULL AND dismissed_player_id IS NULL)
            OR
            (dismissal_type IS NOT NULL AND dismissed_player_id IS NOT NULL)
        ),

    CONSTRAINT deliveries_dismissed_batter_check
        CHECK (
            dismissed_player_id IS NULL
            OR dismissed_player_id IN (striker_id, non_striker_id)
        ),

    CONSTRAINT deliveries_innings_number_unique
        UNIQUE (innings_id, delivery_number)
);


-- =========================================================
-- 2. INNINGS EVENTS
-- Delivery and non-delivery scoring history.
-- =========================================================

CREATE TABLE public.innings_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    innings_id UUID NOT NULL
        REFERENCES public.innings(id) ON DELETE RESTRICT,

    event_number BIGINT NOT NULL,
    event_type VARCHAR(40) NOT NULL,

    delivery_id UUID
        REFERENCES public.deliveries(id) ON DELETE RESTRICT,

    payload JSONB NOT NULL DEFAULT '{}'::JSONB,

    before_state JSONB NOT NULL DEFAULT '{}'::JSONB,
    after_state JSONB NOT NULL DEFAULT '{}'::JSONB,

    actor_member_id UUID
        REFERENCES public.members(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    undone_at TIMESTAMPTZ,

    undone_by_member_id UUID
        REFERENCES public.members(id) ON DELETE RESTRICT,

    undoes_event_id UUID
        REFERENCES public.innings_events(id) ON DELETE RESTRICT,

    CONSTRAINT innings_events_number_positive
        CHECK (event_number > 0),

    CONSTRAINT innings_events_type_check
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
                'undo'
            )
        ),

    CONSTRAINT innings_events_delivery_link_check
        CHECK (
            (event_type = 'delivery' AND delivery_id IS NOT NULL)
            OR
            (event_type <> 'delivery' AND delivery_id IS NULL)
        ),

    CONSTRAINT innings_events_undo_link_check
        CHECK (
            (event_type = 'undo' AND undoes_event_id IS NOT NULL)
            OR
            (event_type <> 'undo' AND undoes_event_id IS NULL)
        ),

    CONSTRAINT innings_events_number_unique
        UNIQUE (innings_id, event_number)
);


CREATE UNIQUE INDEX uq_innings_events_delivery
ON public.innings_events (delivery_id)
WHERE delivery_id IS NOT NULL;

CREATE UNIQUE INDEX uq_innings_events_undo_target
ON public.innings_events (undoes_event_id)
WHERE undoes_event_id IS NOT NULL;


-- =========================================================
-- 3. INNINGS STATE
-- Current players and scoring sequence for each innings.
-- =========================================================

CREATE TABLE public.innings_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    innings_id UUID NOT NULL UNIQUE
        REFERENCES public.innings(id) ON DELETE RESTRICT,

    striker_id UUID
        REFERENCES public.players(id) ON DELETE RESTRICT,

    non_striker_id UUID
        REFERENCES public.players(id) ON DELETE RESTRICT,

    current_bowler_id UUID
        REFERENCES public.players(id) ON DELETE RESTRICT,

    next_batting_position SMALLINT NOT NULL DEFAULT 1,

    last_event_number BIGINT NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT innings_state_distinct_batters
        CHECK (
            striker_id IS NULL
            OR non_striker_id IS NULL
            OR striker_id <> non_striker_id
        ),

    CONSTRAINT innings_state_batting_position_check
        CHECK (next_batting_position > 0),

    CONSTRAINT innings_state_event_number_check
        CHECK (last_event_number >= 0)
);


-- =========================================================
-- 4. INDEXES
-- =========================================================

CREATE INDEX idx_deliveries_innings_over
ON public.deliveries (innings_id, over_number, ball_in_over);

CREATE INDEX idx_deliveries_bowler
ON public.deliveries (bowler_id);

CREATE INDEX idx_deliveries_striker
ON public.deliveries (striker_id);

CREATE INDEX idx_deliveries_dismissed_player
ON public.deliveries (dismissed_player_id)
WHERE dismissed_player_id IS NOT NULL;


CREATE INDEX idx_innings_events_active_history
ON public.innings_events (innings_id, event_number DESC)
WHERE undone_at IS NULL;

CREATE INDEX idx_innings_events_actor
ON public.innings_events (actor_member_id)
WHERE actor_member_id IS NOT NULL;


-- =========================================================
-- 5. SCORE AUDIT ACTIONS
-- Preserve existing actions and add scoring actions.
-- =========================================================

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
        'undo_score_event'
    )
);

COMMIT;