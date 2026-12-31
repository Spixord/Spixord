from django.contrib.auth import authenticate, login

from .models import User
from .security import clear_login_failures, login_blocked, record_login_failure


def sign_in(request, email, password):
    """Returns (user, error). Closed beta: only verified, active users get a session."""
    email = User.objects.normalize_email(email)
    if login_blocked(email):
        return None, "Too many attempts. Try again later."
    user = authenticate(request, username=email, password=password)  # rejects inactive users
    if user is None:
        record_login_failure(email)
        return None, "Invalid email or password."
    if not user.is_verified:
        return None, "Verify your email address before signing in."
    clear_login_failures(email)
    login(request, user)  # rotates session key
    return user, ""
