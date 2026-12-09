ALTER TABLE `entry` ADD `timeline_place` integer;--> statement-breakpoint
-- Chaque Fiche datée reçoit pour place le moment (rowid) où elle a reçu le rang de sa Version
-- courante : la plus ancienne de ses dernières Versions au même rang, sans remonter avant un
-- retour de la Corbeille. C'était l'ordre de la Frise à rang égal avant l'ordre manuel.
WITH `current` AS (
	SELECT e.id AS entry_id, r.rowid AS rid, r.dating
	FROM `entry` e JOIN `entry_revision` r ON r.id = e.current_revision_id
	WHERE r.dating IS NOT NULL
), `since` AS (
	-- `after` : la dernière Version d'avant qui n'était pas à ce rang (sans Datation, ou ailleurs).
	SELECT c.entry_id, c.rid, coalesce((
		SELECT max(x.rowid) FROM `entry_revision` x
		WHERE x.entry_id = c.entry_id AND x.rowid < c.rid AND (
			x.dating IS NULL
			OR json_extract(x.dating, '$.start.year') IS NOT json_extract(c.dating, '$.start.year')
			OR json_extract(x.dating, '$.start.month') IS NOT json_extract(c.dating, '$.start.month')
			OR json_extract(x.dating, '$.start.day') IS NOT json_extract(c.dating, '$.start.day')
		)
	), 0) AS after
	FROM `current` c
), `placed` AS (
	SELECT s.entry_id, coalesce(
		(SELECT max(r.rowid) FROM `entry_revision` r
			WHERE r.entry_id = s.entry_id AND r.nature = 'recovery' AND r.rowid > s.after AND r.rowid <= s.rid),
		(SELECT min(r.rowid) FROM `entry_revision` r
			WHERE r.entry_id = s.entry_id AND r.rowid > s.after AND r.rowid <= s.rid)
	) AS place
	FROM `since` s
)
UPDATE `entry` SET `timeline_place` = (SELECT p.place FROM `placed` p WHERE p.entry_id = `entry`.id);
