from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterUserView, RegisterVendorView, CustomTokenObtainPairView,
    admin_user_list, admin_user_detail,
)

urlpatterns = [
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('login/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/customer/', RegisterUserView.as_view(), name='register_customer'),
    path('register/vendor/', RegisterVendorView.as_view(), name='register_vendor'),

    # Admin User Management
    path('admin/users/', admin_user_list, name='admin_user_list'),
    path('admin/users/<int:user_id>/', admin_user_detail, name='admin_user_detail'),
]
