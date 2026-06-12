from rest_framework.permissions import BasePermission

class IsEcommerceEnabled(BasePermission):
    """
    Permission check to verify if the vendor has E-Shop access enabled.
    Master admins bypass this check.
    """
    message = "E-Shop Module Disabled"

    def has_permission(self, request, view):
        if request.user.is_staff:
            return True
            
        if hasattr(request.user, 'vendor_profile'):
            vendor = request.user.vendor_profile
            # Check via related name
            if hasattr(vendor, 'access_control'):
                return vendor.access_control.ecommerce_enabled
        return True # Non-vendor users (like buyers) or unknown get True, logic handled elsewhere

class IsInventoryEnabled(BasePermission):
    """
    Permission check to verify if the vendor has Inventory access enabled.
    Master admins bypass this check.
    """
    message = "Inventory Module Disabled"

    def has_permission(self, request, view):
        if request.user.is_staff:
            return True
            
        if hasattr(request.user, 'vendor_profile'):
            vendor = request.user.vendor_profile
            if hasattr(vendor, 'access_control'):
                return vendor.access_control.inventory_enabled
        return True
