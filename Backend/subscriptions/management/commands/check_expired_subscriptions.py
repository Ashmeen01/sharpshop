from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from subscriptions.models import VendorSubscription
from services.notification_service import NotificationService
import logging

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Checks and updates expired vendor subscriptions.'

    def handle(self, *args, **options):
        now = timezone.now()
        expired_subs = VendorSubscription.objects.filter(
            status='Active',
            expiry_date__lt=now
        )
        
        count = 0
        for sub in expired_subs:
            sub.status = 'Expired'
            sub.save() # will update vendor profile flags automatically!
            
            try:
                NotificationService.send_subscription_expired(sub.customer, sub)
                self.stdout.write(self.style.SUCCESS(f"Expired subscription for {sub.customer.email}"))
                count += 1
            except Exception as e:
                logger.error(f"Failed to send expiry notification for {sub.customer.email}: {str(e)}")
                
        self.stdout.write(self.style.SUCCESS(f"Successfully processed {count} expired subscriptions."))
