from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import RegisterUserView, RegisterVendorView, CustomTokenObtainPairView

urlpatterns = [
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('login/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/customer/', RegisterUserView.as_view(), name='register_customer'),
    path('register/vendor/', RegisterVendorView.as_view(), name='register_vendor'),
]
