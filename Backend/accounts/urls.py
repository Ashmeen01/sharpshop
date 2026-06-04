from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    path('login/', views.CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('login/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/customer/', views.RegisterUserView.as_view(), name='register_customer'),
    path('register/vendor/', views.RegisterVendorView.as_view(), name='register_vendor'),

    # Password reset
    path('forgot-password/', views.ForgotPasswordView.as_view(), name='forgot_password'),
    path('verify-reset-otp/', views.VerifyResetOTPView.as_view(), name='verify_reset_otp'),
    path('reset-password/', views.ResetPasswordView.as_view(), name='reset_password'),

    # Admin User Management
    path('admin/users/', views.admin_user_list, name='admin_user_list'),
    path('admin/users/<int:user_id>/', views.admin_user_detail, name='admin_user_detail'),

    # Newsletter subscription
    path('subscribe-newsletter/', views.SubscribeNewsletterView.as_view(), name='subscribe_newsletter'),
]
