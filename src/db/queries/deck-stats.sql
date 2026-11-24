-- Aggregated deck stats: each deck plus all descendants. ? = now in epoch ms.
WITH RECURSIVE subtree(root_id, deck_id) AS (
  SELECT id, id FROM decks
  UNION -- UNION (not ALL) so a parent_id cycle terminates instead of looping
  SELECT s.root_id, d.id FROM decks d JOIN subtree s ON d.parent_id = s.deck_id
),
note_stats AS (
  SELECT s.root_id AS deck_id,
         COUNT(DISTINCT n.id) AS total_notes,
         COUNT(CASE WHEN c.state = 0 THEN 1 END) AS new_count,
         COUNT(CASE WHEN c.state != 0 AND c.due <= ? THEN 1 END) AS due_count
  FROM subtree s
  LEFT JOIN notes n ON n.deck_id = s.deck_id
  LEFT JOIN cards c ON c.note_id = n.id
  GROUP BY s.root_id
)
SELECT d.id AS deck_id,
       COALESCE(s.total_notes, 0) AS total_notes,
       COALESCE(s.new_count, 0) AS new_count,
       COALESCE(s.due_count, 0) AS due_count
FROM decks d
LEFT JOIN note_stats s ON s.deck_id = d.id
ORDER BY d.id;
