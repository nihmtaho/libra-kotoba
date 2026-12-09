-- Due cards per local day for 30 days. ?1 = today start, ?2 = end (epoch ms).
SELECT date(MAX(due, ?1) / 1000, 'unixepoch', 'localtime') AS day,
       COUNT(*) AS count
FROM cards
WHERE state != 0 AND due IS NOT NULL AND due < ?2
GROUP BY day
ORDER BY day;
