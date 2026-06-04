from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.views import APIView
from django.utils import timezone
from datetime import timedelta
import secrets
from .serializers import (
    UserRegistrationSerializer,
    VendorRegistrationSerializer,
    CustomTokenObtainPairSerializer,
    ForgotPasswordSerializer,
    VerifyResetOTPSerializer,
    ResetPasswordSerializer,
    NotificationSerializer,
    NotificationPreferenceSerializer,
    NewsletterSubscriptionSerializer,
)
from vendors.models import Vendor
from accounts.models import User, ResetOTP, Notification, NotificationPreference, NewsletterSubscription
from services.email_service import EmailService
from rest_framework_simplejwt.views import TokenObtainPairView


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    throttle_scope = 'login'


class RegisterUserView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    throttle_scope = 'register'

    def perform_create(self, serializer):
        user = serializer.save()
        # Send welcome email (non-blocking)
        try:
            user_name = user.full_name or user.email.split('@')[0]
            if user.email and not user.email.endswith('@sharpshop.local'):
                EmailService.send_welcome_email(
                    user_name=user_name,
                    email=user.email,
                    is_vendor=False,
                )
        except Exception:
            pass


class RegisterVendorView(generics.CreateAPIView):
    serializer_class = VendorRegistrationSerializer
    throttle_scope = 'register'

    def perform_create(self, serializer):
        vendor = serializer.save()
        # Send welcome email to new vendor (non-blocking)
        try:
            user = vendor.user
            user_name = user.full_name or user.email.split('@')[0]
            EmailService.send_welcome_email(
                user_name=user_name,
                email=user.email,
                is_vendor=True,
            )
        except Exception:
            pass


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
    return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)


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
    return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'otp'

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        user = User.objects.get(email__iexact=email)

        # Rate Limiting: max 5 OTP requests per hour
        one_hour_ago = timezone.now() - timedelta(hours=1)
        request_count = ResetOTP.objects.filter(user=user, created_at__gte=one_hour_ago).count()
        if request_count >= 5:
            return Response(
                {"error": "Maximum 5 OTP requests per hour exceeded. Please try again later."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        # Generate secure 5-digit numeric OTP code
        otp_code = "".join(secrets.choice("0123456789") for _ in range(5))
        expires_at = timezone.now() + timedelta(minutes=10)

        # Invalidate any existing active OTPs for the user
        ResetOTP.objects.filter(user=user, is_used=False).update(is_used=True)

        # Create new OTP entry
        otp_obj = ResetOTP.objects.create(
            user=user,
            otp_code=otp_code,
            expires_at=expires_at
        )

        # Send OTP email using Django email service
        try:
            user_name = user.full_name or user.email.split('@')[0]
            reset_url = f"http://localhost:5173/forgot-password?email={user.email}&otp={otp_code}"
            EmailService.send_password_reset_email(
                user_name=user_name,
                email=user.email,
                otp=otp_code,
                reset_url=reset_url
            )
        except Exception as e:
            return Response(
                {"error": "Failed to send reset email. Please try again later."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # Audit log the password reset request
        try:
            from accounts.audit import log_security_event
            log_security_event(user=user, action='PASSWORD_RESET_REQUESTED', resource=f'User/{user.pk}', request=request)
        except Exception:
            pass

        return Response({"message": "Password reset OTP sent to your email."}, status=status.HTTP_200_OK)


class VerifyResetOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyResetOTPSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)

        # Find the latest active OTP for the user
        otp_obj = ResetOTP.objects.filter(
            user=user,
            is_used=False,
            expires_at__gt=timezone.now()
        ).order_by('-created_at').first()

        if not otp_obj:
            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)

        # Check verification attempts limit
        if otp_obj.verification_attempts >= 5:
            return Response(
                {"error": "Maximum verification attempts exceeded."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify OTP
        if otp_obj.otp_code == otp:
            return Response({"success": True}, status=status.HTTP_200_OK)
        else:
            # Increment failed attempts count
            otp_obj.verification_attempts += 1
            otp_obj.save()
            
            if otp_obj.verification_attempts >= 5:
                return Response(
                    {"error": "Maximum verification attempts exceeded."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']
        password = serializer.validated_data['password']

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)

        # Find the latest active OTP for the user
        otp_obj = ResetOTP.objects.filter(
            user=user,
            is_used=False,
            expires_at__gt=timezone.now()
        ).order_by('-created_at').first()

        if not otp_obj:
            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)

        # Check verification attempts limit
        if otp_obj.verification_attempts >= 5:
            return Response(
                {"error": "Maximum verification attempts exceeded."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify OTP
        if otp_obj.otp_code == otp:
            # Mark OTP as used and invalidate all active OTPs permanently
            otp_obj.is_used = True
            otp_obj.save()
            ResetOTP.objects.filter(user=user, is_used=False).update(is_used=True)

            # Update User Password
            user.set_password(password)
            user.save()

            # Audit log the successful password reset
            try:
                from accounts.audit import log_security_event
                log_security_event(user=user, action='PASSWORD_CHANGED', resource=f'User/{user.pk}', request=request)
            except Exception:
                pass

            return Response(
                {"message": "Password reset successfully. You can now login with your new password."},
                status=status.HTTP_200_OK
            )
        else:
            # Increment failed attempts count
            otp_obj.verification_attempts += 1
            otp_obj.save()

            if otp_obj.verification_attempts >= 5:
                return Response(
                    {"error": "Maximum verification attempts exceeded."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)


class TestSendEmailView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        recipient = "alameenrabiu99@gmail.com"
        try:
            EmailService.send_password_reset_email(
                user_name="Alameen Rabiu",
                email=recipient,
                otp="12345",
                reset_url="http://localhost:5173/forgot-password?email=alameenrabiu99@gmail.com&otp=12345"
            )
            return Response(
                {"message": f"Sample branded email sent successfully to {recipient}."},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {"error": f"Failed to send email: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ─────────────────────────────────────────────
#  NEWSLETTER AND CENTRALIZED NOTIFICATIONS
# ─────────────────────────────────────────────

class SubscribeNewsletterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({"error": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)
        subscription, created = NewsletterSubscription.objects.get_or_create(email=email)
        if created:
            return Response({"message": "Successfully subscribed to the newsletter!"}, status=status.HTTP_201_CREATED)
        return Response({"message": "You are already subscribed to the newsletter."}, status=status.HTTP_200_OK)


from rest_framework.pagination import PageNumberPagination

class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        user = self.request.user
        queryset = Notification.objects.filter(user=user).order_by('-created_at')
        
        notification_type = self.request.query_params.get('notification_type')
        channel = self.request.query_params.get('channel')
        status_param = self.request.query_params.get('status')
        is_read = self.request.query_params.get('is_read')

        if notification_type:
            queryset = queryset.filter(notification_type=notification_type)
        if channel:
            queryset = queryset.filter(channel=channel)
        if status_param:
            queryset = queryset.filter(status=status_param)
        if is_read is not None:
            is_read_bool = is_read.lower() == 'true'
            queryset = queryset.filter(is_read=is_read_bool)
            
        return queryset


class UnreadNotificationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        unread_notifications = Notification.objects.filter(user=user, is_read=False).order_by('-created_at')
        unread_count = unread_notifications.count()
        serializer = NotificationSerializer(unread_notifications, many=True)
        return Response({
            'unread_count': unread_count,
            'notifications': serializer.data
        }, status=status.HTTP_200_OK)


class MarkNotificationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            notification = Notification.objects.get(id=pk, user=request.user)
        except Notification.DoesNotExist:
            return Response({"error": "Notification not found."}, status=status.HTTP_404_NOT_FOUND)
        
        notification.is_read = True
        notification.status = 'READ'
        notification.save()
        return Response({"message": "Notification marked as read."}, status=status.HTTP_200_OK)


class MarkAllNotificationsReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True, status='READ')
        return Response({"message": "All notifications marked as read."}, status=status.HTTP_200_OK)


class NotificationPreferenceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        pref, _ = NotificationPreference.objects.get_or_create(user=request.user)
        serializer = NotificationPreferenceSerializer(pref)
        return Response(serializer.data)

    def put(self, request):
        pref, _ = NotificationPreference.objects.get_or_create(user=request.user)
        serializer = NotificationPreferenceSerializer(pref, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TestNotificationsView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = "alameenrabiu99@gmail.com"
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'full_name': 'Alameen Rabiu',
                'phone_number': '+2348000000000',
                'is_active': True
            }
        )
        if created:
            user.set_password("TestPassword123!")
            user.save()
            
        pref, _ = NotificationPreference.objects.get_or_create(user=user)
        pref.email_enabled = True
        pref.sms_enabled = True
        pref.whatsapp_enabled = True
        pref.in_app_enabled = True
        pref.save()

        class MockOrder:
            def __init__(self, id, total_amount):
                self.id = id
                self.total_amount = total_amount
            def __str__(self):
                return str(self.id)

        class MockSubscription:
            def __init__(self, id):
                self.id = id
            def __str__(self):
                return str(self.id)

        from services.notification_service import NotificationService
        
        NotificationService.send_order_created(
            user=user,
            order=MockOrder(1001, "25000.00"),
            email=True,
            sms=True,
            whatsapp=True,
            in_app=True
        )

        NotificationService.send_payment_received(
            user=user,
            order=MockOrder(1001, "25000.00"),
            email=True,
            sms=True,
            whatsapp=True,
            in_app=True
        )

        NotificationService.send_vendor_approved(
            user=user,
            order=MockOrder(1001, "25000.00"),
            email=True,
            sms=True,
            whatsapp=True,
            in_app=True
        )

        NotificationService.send_subscription_expired(
            user=user,
            subscription=MockSubscription(55),
            email=True,
            sms=True,
            whatsapp=True,
            in_app=True
        )

        return Response({
            "message": "All test notifications (Order Created, Payment Received, Vendor Approved, Subscription Expired) successfully triggered to alameenrabiu99@gmail.com across all channels."
        }, status=status.HTTP_200_OK)


class AdminNotificationMetricsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        from django.db.models import Count

        total_notifications = Notification.objects.count()
        failed_count = Notification.objects.filter(status='FAILED').count()
        sent_count = Notification.objects.filter(status='SENT').count()
        pending_count = Notification.objects.filter(status='PENDING').count()
        read_count = Notification.objects.filter(status='READ').count()

        channel_breakdown = Notification.objects.values('channel').annotate(count=Count('id'))
        type_breakdown = Notification.objects.values('notification_type').annotate(count=Count('id'))

        return Response({
            'total_notifications': total_notifications,
            'status_counts': {
                'PENDING': pending_count,
                'SENT': sent_count,
                'FAILED': failed_count,
                'READ': read_count
            },
            'channel_breakdown': {item['channel']: item['count'] for item in channel_breakdown},
            'type_breakdown': {item['notification_type']: item['count'] for item in type_breakdown}
        }, status=status.HTTP_200_OK)

