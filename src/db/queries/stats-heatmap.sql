-- Reviews per local day for the last 365 days. ? = first day (epoch ms).
SELECT date(reviewed_at / 1000, 'unixepoch', 'localtime') AS day,
       COUNT(*) AS count
FROM review_logs
WHERE reviewed_at >= ?
GROUP BY day
ORDER BY day;
