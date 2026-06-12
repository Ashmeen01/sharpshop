from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Vendor, BusinessAccessControl

@receiver(post_save, sender=Vendor)
def create_business_access_control(sender, instance, created, **kwargs):
    if created:
        BusinessAccessControl.objects.get_or_create(vendor=instance)
