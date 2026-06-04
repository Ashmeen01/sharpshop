"""
Audit Logging Utility for Sharp Shop
=====================================
Provides:
  - log_security_event()   — record security and business events to AuditLog
  - Django signal handlers — auto-log user login and logout events

Usage:
    from accounts.audit import log_security_event
    log_security_event(user=request.user, action='PRODUCT_CREATED', resource=f'Product/{product.id}', request=request)
"""

import logging
from django.contrib.auth.signals import user_logged_in, user_logged_out
from django.dispatch import receiver

logger = logging.getLogger(__name__)


def get_client_ip(request):
    """Extract real client IP from request headers, accounting for reverse proxies."""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def log_security_event(user, action: str, resource: str = None, request=None, extra: dict = None):
    """
    Log a security or business critical event to the AuditLog table.

    Parameters:
        user        — The user performing the action (None for anonymous).
        action      — Short action code. E.g.: 'LOGIN', 'LOGOUT', 'PRODUCT_CREATED',
                      'PASSWORD_CHANGE', 'SUBSCRIPTION_CHANGE', 'ORDER_ACTION',
                      'PAYMENT_ACTION', 'ADMIN_ACTION', 'PERMISSION_VIOLATION'.
        resource    — String identifier for the target resource. E.g. 'Product/42'.
        request     — Django Request object (used to extract IP and user agent).
        extra       — Optional dict with any additional context to log as info.
    """
    from accounts.models import AuditLog

    ip_address = None
    user_agent = None

    if request:
        ip_address = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')

    try:
        AuditLog.objects.create(
            user=user if (user and getattr(user, 'pk', None)) else None,
            action=action,
            resource=resource or '',
            ip_address=ip_address,
            user_agent=user_agent,
        )
        logger.info(f"[AUDIT] {action} | User: {getattr(user, 'email', 'anonymous')} | Resource: {resource} | IP: {ip_address}")
    except Exception as e:
        logger.error(f"Failed to write AuditLog for action '{action}': {str(e)}")


# ────────────────────────────────────────────────────
#  Django Signal Handlers for automatic login/logout
# ────────────────────────────────────────────────────

@receiver(user_logged_in)
def on_user_login(sender, request, user, **kwargs):
    """Automatically records a LOGIN event each time a user authenticates."""
    log_security_event(
        user=user,
        action='LOGIN',
        resource=f'User/{user.pk}',
        request=request,
    )


@receiver(user_logged_out)
def on_user_logout(sender, request, user, **kwargs):
    """Automatically records a LOGOUT event each time a user signs out."""
    log_security_event(
        user=user,
        action='LOGOUT',
        resource=f'User/{getattr(user, "pk", "unknown")}',
        request=request,
    )
