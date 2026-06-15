from django.core.management.base import BaseCommand
from django.utils import timezone
from vendors.models import Vendor
from subscriptions.models import VendorSubscription

class Command(BaseCommand):
    help = 'Automatically expires free trials and paid subscriptions'

    def handle(self, *args, **options):
        now = timezone.now()
        expired_trials = 0
        expired_subs = 0

        # Process free trials
        trials = Vendor.objects.filter(
            subscription_status='Trial',
            free_trial_expiry_date__lt=now,
            is_shop_active=True
        )
        for vendor in trials:
            vendor.subscription_status = 'Expired'
            vendor.is_shop_active = False
            vendor.save()
            expired_trials += 1

        # Process paid subscriptions
        active_subs = VendorSubscription.objects.filter(
            status='Active',
            expiry_date__lt=now
        )
        for sub in active_subs:
            sub.status = 'Expired'
            sub.save()
            
            vendor = sub.vendor
            # Check if vendor has another active sub before deactivating shop
            if not VendorSubscription.objects.filter(vendor=vendor, status='Active', expiry_date__gte=now).exists():
                vendor.subscription_status = 'Expired'
                vendor.is_shop_active = False
                vendor.save()
            expired_subs += 1

        self.stdout.write(self.style.SUCCESS(
            f'Successfully processed expirations. Expired {expired_trials} trials and {expired_subs} paid subscriptions.'
        ))
