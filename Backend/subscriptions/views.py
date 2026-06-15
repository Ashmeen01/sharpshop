from vendors.permissions import IsEcommerceEnabled
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from datetime import timedelta
from .models import PlatformSettings, VendorSubscription
from .serializers import PlatformSettingsSerializer, VendorSubscriptionSerializer

@api_view(['GET'])
def get_platform_settings(request):
    """Retrieve platform subscription settings"""
    settings = PlatformSettings.objects.first()
    if not settings:
        settings = PlatformSettings.objects.create()
    serializer = PlatformSettingsSerializer(settings)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def subscribe_to_plan(request):
    """Allows a vendor to register their intent for a subscription"""
    user = request.user
    
    if not hasattr(user, 'vendor_profile'):
        return Response({"error": "User is not a registered vendor."}, status=status.HTTP_403_FORBIDDEN)
        
    vendor = user.vendor_profile
        
    # Check if a pending active sub exists
    existing_sub = VendorSubscription.objects.filter(vendor=vendor, status='Pending').first()
    if existing_sub:
        return Response({"message": "Subscription request updated.", "status": "Pending"}, status=status.HTTP_200_OK)
        
    new_sub = VendorSubscription.objects.create(
        vendor=vendor,
        customer=user,
        status='Pending',
        amount_paid=0.00,
        start_date=timezone.now(),
        expiry_date=timezone.now() + timedelta(days=30)
    )
    
    return Response({"message": "Subscription request created successfully. Awaiting payment confirmation.", "status": new_sub.status}, status=status.HTTP_201_CREATED)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_list_subscriptions(request):
    """Admin-only endpoint to list all vendor subscriptions."""
    if not request.user.is_staff:
        return Response({'error': 'Permission denied'}, status=403)
    subs = VendorSubscription.objects.select_related('vendor', 'customer').order_by('-start_date')
    serializer = VendorSubscriptionSerializer(subs, many=True)
    return Response(serializer.data)
