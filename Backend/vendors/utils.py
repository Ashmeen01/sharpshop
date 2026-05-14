def get_vendor(user):
    """Return the vendor profile for the current user, or None."""
    if user.is_staff:
        return None  # admin has no vendor; must specify
    return getattr(user, 'vendor_profile', None)
