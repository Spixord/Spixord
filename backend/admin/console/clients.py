from backend_shared.internal_auth import internal_request


def applications_decide(application_id, decision, note, actor_id):
    return internal_request(
        "POST",
        "applications",
        f"/internal/applications/{application_id}/decision",
        payload={"decision": decision, "note": note},
        actor=str(actor_id),
    )


def applications_gov_id_link(application_id, actor_id):
    return internal_request(
        "GET",
        "applications",
        f"/internal/applications/{application_id}/government-id-link",
        actor=str(actor_id),
    )
