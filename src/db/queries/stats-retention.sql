-- Retention for one deck subtree, or all decks when ?1 is null. ?2 = since (epoch ms).
WITH RECURSIVE subtree(deck_id) AS (
  SELECT id FROM decks WHERE ?1 IS NULL OR id = ?1
  UNION
  SELECT d.id FROM decks d JOIN subtree s ON d.parent_id = s.deck_id
)
SELECT COUNT(*) AS reviews,
       COUNT(CASE WHEN rl.rating > 1 THEN 1 END) AS remembered
FROM review_logs rl
JOIN cards c ON c.id = rl.card_id
JOIN notes n ON n.id = c.note_id
WHERE rl.reviewed_at >= ?2
  AND n.deck_id IN (SELECT deck_id FROM subtree);
