-- Removes the AI-written event description added in 0021_event_description.sql.
-- It added little for readers and, being regenerated in different words on
-- every scan, kept muddying the pending-change review.

alter table events drop column if exists description;
alter table events_pending drop column if exists description;
alter table event_series drop column if exists description;
