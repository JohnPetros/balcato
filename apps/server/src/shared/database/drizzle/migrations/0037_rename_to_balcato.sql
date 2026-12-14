ALTER TYPE "public"."billing_plan_code" RENAME VALUE 'scoops-complete' TO 'balcato-complete';--> statement-breakpoint
DROP TRIGGER IF EXISTS events_notify_scoops_event_insert ON public.events;--> statement-breakpoint
DROP FUNCTION IF EXISTS public.notify_scoops_event_insert();--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.notify_balcato_event_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM pg_notify('balcato_events', NEW.id::text);
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER events_notify_balcato_event_insert
AFTER INSERT ON public.events
FOR EACH ROW
EXECUTE FUNCTION public.notify_balcato_event_insert();--> statement-breakpoint
DROP TRIGGER IF EXISTS notifications_notify_scoops_communication_notification_insert ON public.notifications;--> statement-breakpoint
DROP FUNCTION IF EXISTS public.notify_scoops_communication_notification_insert();--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.notify_balcato_communication_notification_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM pg_notify(
    'balcato_notifications',
    json_build_object(
      'notificationId', NEW.id,
      'recipientUserId', NEW.recipient_user_id,
      'establishmentId', NEW.establishment_id
    )::text
  );
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER notifications_notify_balcato_communication_notification_insert
AFTER INSERT ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.notify_balcato_communication_notification_insert();
