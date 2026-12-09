-- Local days with at least one review, newest first.
SELECT DISTINCT date(reviewed_at / 1000, 'unixepoch', 'localtime') AS day
FROM review_logs
ORDER BY day DESC;
