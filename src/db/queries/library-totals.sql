-- Library totals across every deck. Not recursive, so nothing can be counted twice. ? = now in epoch ms.
SELECT
  (SELECT COUNT(*) FROM decks) AS deck_count,
  (SELECT COUNT(*) FROM notes) AS total_notes,
  (SELECT COUNT(*) FROM cards WHERE state = 0) AS new_count,
  (SELECT COUNT(*) FROM cards WHERE state != 0 AND due <= ?) AS due_count;
