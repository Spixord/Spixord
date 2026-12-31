import ipaddress

from django.conf import settings


def _trusted(ip):
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return any(addr in ipaddress.ip_network(c) for c in settings.TRUSTED_PROXY_CIDRS)


def client_ip(request):
    remote = request.META.get("REMOTE_ADDR", "")
    if not _trusted(remote):
        return remote
    chain = [
        p.strip() for p in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if p.strip()
    ]
    for hop in reversed(chain):  # rightmost untrusted hop is the client
        if not _trusted(hop):
            return hop
    return remote
