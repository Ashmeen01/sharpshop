from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.utils import timezone
from datetime import timedelta
from accounts.models import User, ResetOTP

class PasswordRecoveryTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(  # type: ignore
            email="testuser@example.com",
            password="oldpassword123",
            full_name="Test User"
        )
        self.forgot_url = reverse('forgot_password')
        self.verify_url = reverse('verify_otp' if False else 'verify_reset_otp')
        self.reset_url = reverse('reset_password')

    def tearDown(self):
        from django.core.cache import cache
        cache.clear()
        super().tearDown()

    def test_forgot_password_success(self):
        # 1. Request OTP
        response = self.client.post(self.forgot_url, {"email": "testuser@example.com"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("message", response.data)
        
        # Verify ResetOTP is created in database
        otp_count = ResetOTP.objects.filter(user=self.user).count()
        self.assertEqual(otp_count, 1)
        
        otp_obj = ResetOTP.objects.filter(user=self.user).first()
        self.assertIsNotNone(otp_obj)
        assert otp_obj is not None
        self.assertEqual(len(otp_obj.otp_code), 5)
        self.assertFalse(otp_obj.is_used)

    def test_forgot_password_non_existent_email(self):
        response = self.client.post(self.forgot_url, {"email": "nonexistent@example.com"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_otp_rate_limiting_requests(self):
        # Request 5 times
        for _ in range(5):
            response = self.client.post(self.forgot_url, {"email": "testuser@example.com"})
            self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # 6th request should fail with 429
        response = self.client.post(self.forgot_url, {"email": "testuser@example.com"})
        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertTrue("error" in response.data or "detail" in response.data)

    def test_verify_otp_success(self):
        # Generate OTP
        self.client.post(self.forgot_url, {"email": "testuser@example.com"})
        otp_obj = ResetOTP.objects.filter(user=self.user, is_used=False).first()
        self.assertIsNotNone(otp_obj)
        assert otp_obj is not None
        
        response = self.client.post(self.verify_url, {
            "email": "testuser@example.com",
            "otp": otp_obj.otp_code
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"success": True})

    def test_verify_otp_invalid_code(self):
        self.client.post(self.forgot_url, {"email": "testuser@example.com"})
        
        response = self.client.post(self.verify_url, {
            "email": "testuser@example.com",
            "otp": "99999" # wrong OTP
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)

    def test_verify_otp_rate_limiting_attempts(self):
        self.client.post(self.forgot_url, {"email": "testuser@example.com"})
        otp_obj = ResetOTP.objects.filter(user=self.user, is_used=False).first()
        self.assertIsNotNone(otp_obj)
        assert otp_obj is not None

        # Submit wrong OTP 5 times
        for i in range(5):
            response = self.client.post(self.verify_url, {
                "email": "testuser@example.com",
                "otp": f"0000{i}"
            })
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        # 6th verification attempt should fail indicating rate limit / blocked
        response = self.client.post(self.verify_url, {
            "email": "testuser@example.com",
            "otp": otp_obj.otp_code # even correct one now fails
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)
        self.assertEqual(response.data["error"], "Maximum verification attempts exceeded.")

    def test_reset_password_success(self):
        # Generate OTP
        self.client.post(self.forgot_url, {"email": "testuser@example.com"})
        otp_obj = ResetOTP.objects.filter(user=self.user, is_used=False).first()
        self.assertIsNotNone(otp_obj)
        assert otp_obj is not None

        response = self.client.post(self.reset_url, {
            "email": "testuser@example.com",
            "otp": otp_obj.otp_code,
            "password": "newsecurepassword123"
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("message", response.data)

        # Verify password is changed
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("newsecurepassword123"))

        # Verify OTP is marked as used
        otp_obj.refresh_from_db()
        self.assertTrue(otp_obj.is_used)

        # Verify old OTP cannot be verified anymore
        response = self.client.post(self.verify_url, {
            "email": "testuser@example.com",
            "otp": otp_obj.otp_code
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


from accounts.models import Notification, NotificationPreference, NewsletterSubscription

class NotificationSystemTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="notifuser@example.com",
            password="securepassword123",
            full_name="Notification User",
            phone_number="+2348000000001"
        )
        self.admin = User.objects.create_superuser(
            email="adminuser@example.com",
            password="adminpassword123",
            full_name="Admin User"
        )
        self.list_url = reverse('notification_list')
        self.unread_url = reverse('notification_unread')
        self.mark_all_read_url = reverse('notification_mark_all_read')
        self.prefs_url = reverse('notification_preferences')
        self.subscribe_url = reverse('subscribe_newsletter')
        self.metrics_url = reverse('admin_notification_metrics')

    def test_newsletter_subscription(self):
        # 1. Subscribe new email
        response = self.client.post(self.subscribe_url, {"email": "subscriber@example.com"})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(NewsletterSubscription.objects.filter(email="subscriber@example.com").exists())

        # 2. Subscribe existing email (should return 200 OK without creating duplicate)
        response = self.client.post(self.subscribe_url, {"email": "subscriber@example.com"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(NewsletterSubscription.objects.filter(email="subscriber@example.com").count(), 1)

    def test_notification_creation_and_listing(self):
        # 1. Check auto-created preference
        pref = NotificationPreference.objects.filter(user=self.user).first()
        self.assertIsNotNone(pref)
        self.assertTrue(pref.email_enabled)

        # 2. Authenticate
        self.client.force_authenticate(user=self.user)

        # 3. Create a notification
        Notification.objects.create(
            user=self.user,
            title="Test Alert",
            message="This is a test notification",
            notification_type="SYSTEM",
            channel="IN_APP",
            status="SENT"
        )

        # 4. Fetch notifications list
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(response.data['results'][0]['title'], "Test Alert")

    def test_unread_count_and_mark_read(self):
        self.client.force_authenticate(user=self.user)

        # Create two notifications
        n1 = Notification.objects.create(
            user=self.user,
            title="Notif 1",
            message="Msg 1",
            notification_type="SYSTEM",
            channel="IN_APP",
            status="SENT",
            is_read=False
        )
        n2 = Notification.objects.create(
            user=self.user,
            title="Notif 2",
            message="Msg 2",
            notification_type="SYSTEM",
            channel="IN_APP",
            status="SENT",
            is_read=False
        )

        # Fetch unread notifications
        response = self.client.get(self.unread_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['unread_count'], 2)

        # Mark one read
        mark_read_url = reverse('notification_mark_read', kwargs={'pk': n1.id})
        response = self.client.post(mark_read_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Verify unread count is 1
        response = self.client.get(self.unread_url)
        self.assertEqual(response.data['unread_count'], 1)

        # Mark all read
        response = self.client.post(self.mark_all_read_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Verify unread count is 0
        response = self.client.get(self.unread_url)
        self.assertEqual(response.data['unread_count'], 0)

    def test_notification_preferences_get_and_put(self):
        self.client.force_authenticate(user=self.user)

        # Get prefs
        response = self.client.get(self.prefs_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['email_enabled'])

        # Update prefs
        response = self.client.put(self.prefs_url, {
            'email_enabled': False,
            'sms_enabled': False
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data['email_enabled'])
        self.assertFalse(response.data['sms_enabled'])

        # Check database
        pref = NotificationPreference.objects.get(user=self.user)
        self.assertFalse(pref.email_enabled)
        self.assertFalse(pref.sms_enabled)

    def test_admin_metrics(self):
        self.client.force_authenticate(user=self.admin)

        # Create notifications of different types
        Notification.objects.create(
            user=self.user,
            title="System Alert",
            message="Hello",
            notification_type="SYSTEM",
            channel="EMAIL",
            status="SENT"
        )
        Notification.objects.create(
            user=self.user,
            title="Order Alert",
            message="Hello",
            notification_type="ORDER_CREATED",
            channel="SMS",
            status="FAILED"
        )

        response = self.client.get(self.metrics_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_notifications'], 2)
        self.assertEqual(response.data['status_counts']['SENT'], 1)
        self.assertEqual(response.data['status_counts']['FAILED'], 1)
        self.assertEqual(response.data['channel_breakdown']['EMAIL'], 1)
        self.assertEqual(response.data['channel_breakdown']['SMS'], 1)

