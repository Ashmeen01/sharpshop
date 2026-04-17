from rest_framework import generics
from rest_framework.response import Response
from rest_framework import status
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
