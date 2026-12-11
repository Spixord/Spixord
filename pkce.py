import base64
import hashlib
import secrets

v = secrets.token_urlsafe(64)
c = base64.urlsafe_b64encode(hashlib.sha256(v.encode()).digest()).rstrip(b"=").decode()
print("verifier:", v)
print(f"http://localhost/oidc/authorize/?response_type=code&client_id=artemis-runtime&redirect_uri=http://127.0.0.1:53682/callback&scope=openid%20profile%20email&code_challenge={c}&code_challenge_method=S256&state=abc&nonce=xyz")