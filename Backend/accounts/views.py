from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from .serializers import UserRegistrationSerializer, VendorRegistrationSerializer, CustomTokenObtainPairSerializer
from vendors.models import Vendor
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.views import TokenObtainPairView

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterUserView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer


class RegisterVendorView(generics.CreateAPIView):
    serializer_class = VendorRegistrationSerializer


# ─────────────────────────────────────────────
#  ADMIN: USER MANAGEMENT
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_user_list(request):
    """Admin: List all users or create a new user."""
    if request.method == 'GET':
        users = User.objects.all().order_by('-date_joined')
        data = []
        for u in users:
            shop_name = None
            if hasattr(u, 'vendor_profile'):
                try:
                    if hasattr(u.vendor_profile, 'shop'):
                        shop_name = u.vendor_profile.shop.shop_name
                except:
                    pass
            
            data.append({
                'id': u.id,
                'full_name': u.full_name,
                'email': u.email,
                'phone_number': u.phone_number,
                'is_vendor': u.is_vendor,
                'is_staff': u.is_staff,
                'is_active': u.is_active,
                'date_joined': u.date_joined,
                'has_vendor_profile': hasattr(u, 'vendor_profile'),
                'shop_name': shop_name,
            })
        return Response(data)

    elif request.method == 'POST':
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            if request.data.get('is_staff'):
                user.is_staff = True
                user.save()
            return Response({
                'id': user.id,
                'full_name': user.full_name,
                'email': user.email,
                'message': 'User created successfully.',
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_user_detail(request, user_id):
    """Admin: Get, update, or delete a specific user."""
    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response({
            'id': user.id,
            'full_name': user.full_name,
            'email': user.email,
            'phone_number': user.phone_number,
            'is_vendor': user.is_vendor,
            'is_staff': user.is_staff,
            'is_active': user.is_active,
            'date_joined': user.date_joined,
        })

    elif request.method in ['PUT', 'PATCH']:
        data = request.data
        for field in ['full_name', 'email', 'phone_number', 'is_active', 'is_staff', 'is_vendor']:
            if field in data:
                setattr(user, field, data[field])
        user.save()
        return Response({'message': 'User updated successfully.'})

    elif request.method == 'DELETE':
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
