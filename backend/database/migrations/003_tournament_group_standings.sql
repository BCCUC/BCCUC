BEGIN;

-- Add group assignment for each team participating in a tournament.
ALTER TABLE public.tournament_teams
ADD COLUMN group_name VARCHAR(20);

-- Only the two tournament groups are accepted.
-- NULL is temporarily allowed so existing tournament records remain valid
-- until their group assignments are entered.
ALTER TABLE public.tournament_teams
ADD CONSTRAINT tournament_teams_group_name_check
CHECK (
    group_name IS NULL
    OR group_name IN ('Group A', 'Group B')
);

COMMIT;