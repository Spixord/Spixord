import json

from celery import shared_task
from django.contrib.auth import get_user_model

User = get_user_model()


@shared_task
def process_application_event(event_data):
    """
    Process role upgrade events from the applications service and update user roles.
    """
    try:
        data = json.loads(event_data)
        event_type = data.get("event_type")
        application_data = data.get("data", {})

        if event_type == "application.processed":
            user_id = application_data.get("user_id")
            new_status = application_data.get("status")
            role_type = application_data.get(
                "role_type"
            )  # Ensure role_type is received

            if not user_id or not role_type:
                print("Missing user_id or role_type in event data")
                return

            user = User.objects.get(id=user_id)

            if new_status == "approved":
                user.add_role(role_type)
            elif new_status == "rejected":
                user.remove_role(role_type)

    except Exception as e:
        print(f"Error processing application event: {e}")
