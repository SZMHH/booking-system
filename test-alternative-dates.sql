-- Test query to check if alternative_dates is being stored
SELECT id, participant_name, slot_id, alternative_dates, created_at 
FROM bookings 
WHERE slot_id IS NULL 
LIMIT 5;
