from graphql_jwt.utils import jwt_payload


def payload_handler(user, context=None):
    payload = jwt_payload(user, context)
    payload["user_id"] = str(user.id)
    payload["is_admin"] = user.is_admin
    return payload
