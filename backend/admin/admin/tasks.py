# admin_app/tasks.py
import requests
from django.conf import settings
from django.core.cache import cache

from celery import shared_task


@shared_task
def aggregate_data_task(access_token, first=10, after=None):
    """
    Aggregates data from Auth and Applications microservices using
    the provided access token (from the client's HTTP‑only cookies) for authentication.
    """
    cookie_header = f"access={access_token}"
    headers = {
        "Cookie": cookie_header,
        "Content-Type": "application/json",
    }

    auth_query = f"""
    {{
        allUsers(first: {first}, after: "{after}" if after else null) {{
            edges {{
                node {{
                    id
                    email
                }}
            }}
            pageInfo {{
                hasNextPage
                endCursor
            }}
        }}
    }}
    """
    auth_response = requests.post(
        settings.AUTH_SERVICE_GRAPHQL_URL,
        json={"query": auth_query},
        headers=headers,
        timeout=10,
    )
    auth_data = auth_response.json().get("data", {}).get("allUsers", {})

    applications_query = f"""
    {{
        allArtistApplications(first: {first}, after: "{after}" if after else null) {{
            edges {{
                node {{
                    id
                    status
                    applicant {{
                        email
                    }}
                }}
            }}
            pageInfo {{
                hasNextPage
                endCursor
            }}
        }}
    }}
    """
    app_response = requests.post(
        settings.APPLICATIONS_SERVICE_GRAPHQL_URL,
        json={"query": applications_query},
        headers=headers,
        timeout=10,
    )
    app_data = app_response.json().get("data", {}).get("allArtistApplications", {})

    aggregated_data = {
        "users": auth_data.get("edges", []),
        "applications": app_data.get("edges", []),
        "pageInfo": {
            "users": auth_data.get("pageInfo", {}),
            "applications": app_data.get("pageInfo", {}),
        },
    }

    cache_key = f"aggregated_data_{first}_{after}"
    cache.set(cache_key, aggregated_data, timeout=300)

    return aggregated_data
