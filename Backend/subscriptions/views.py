from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from datetime import timedelta
from .models import SubscriptionPlan, VendorSubscription
from .serializers import SubscriptionPlanSerializer

@api_view(['GET'])
def get_plans(request):
    """Retrieve all available subscription plans"""
    plans = SubscriptionPlan.objects.all()
    serializer = SubscriptionPlanSerializer(plans, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def subscribe_to_plan(request):
    """Allows a vendor to register their intent for a subscription plan"""
    user = request.user
    
    if not hasattr(user, 'vendor_profile'):
        return Response({"error": "User is not a registered vendor."}, status=status.HTTP_403_FORBIDDEN)
        
    vendor = user.vendor_profile
    plan_id = request.data.get('plan_id')
    
    if not plan_id:
        return Response({"error": "Plan ID is required."}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        plan = SubscriptionPlan.objects.get(id=plan_id)
    except SubscriptionPlan.DoesNotExist:
        return Response({"error": "Invalid Plan ID."}, status=status.HTTP_404_NOT_FOUND)
        
    # Check if a pending active sub exists
    existing_sub = VendorSubscription.objects.filter(vendor=vendor, payment_status='pending').first()
    if existing_sub:
        existing_sub.plan = plan
        existing_sub.save()
        return Response({"message": "Subscription request updated.", "status": "pending"}, status=status.HTTP_200_OK)
        
    new_sub = VendorSubscription.objects.create(
        vendor=vendor,
        plan=plan,
        payment_status='pending',
        end_date=timezone.now() + timedelta(days=30)
    )
    
    return Response({"message": "Subscription request created successfully. Awaiting payment confirmation.", "status": new_sub.payment_status}, status=status.HTTP_201_CREATED)
