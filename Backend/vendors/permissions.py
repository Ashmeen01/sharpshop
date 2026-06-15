from rest_framework.permissions import BasePermission

class IsEcommerceEnabled(BasePermission):
    """
    Permission check to verify if the vendor has E-Shop access enabled and an active shop.
    Master admins bypass this check.
    """
    message = "E-Shop Module Disabled or Subscription Expired."

    def has_permission(self, request, view):
        if request.user.is_staff:
            return True
            
        if hasattr(request.user, 'vendor_profile'):
            vendor = request.user.vendor_profile
            # Check if shop is active
            if not vendor.is_shop_active:
                self.message = "Your subscription has expired. Please renew to access this feature."
                return False
            # Check via related name
            if hasattr(vendor, 'access_control'):
                if not vendor.access_control.ecommerce_enabled:
                    self.message = "E-Shop Module Disabled"
                    return False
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

class IsShopActive(BasePermission):
    """
    Permission check to verify if the vendor's shop is active (i.e., not expired).
    Master admins bypass this check.
    """
    message = "Your subscription has expired. Please renew to access this feature."

    def has_permission(self, request, view):
        if request.user.is_staff:
            return True
            
        if hasattr(request.user, 'vendor_profile'):
            vendor = request.user.vendor_profile
            return vendor.is_shop_active
        return True
