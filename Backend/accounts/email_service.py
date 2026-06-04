from django.core.mail import send_mail
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

def send_otp_email(user_name, email, otp):
    """
    Sends a 5-digit password reset OTP code to the user's email.
    """
    subject = "Password Reset Code"
    
    # Clean template matching the user requirement exactly
    message = (
        f"Hello {user_name},\n\n"
        f"Your password reset code is:\n\n"
        f"{otp}\n\n"
        f"This code expires in 10 minutes.\n\n"
        f"If you did not request a password reset, ignore this email."
    )
    
    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', '') or 'noreply@sharpshop.com'
    
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[email],
            fail_silently=False,
        )
        logger.info(f"OTP email sent to {email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send OTP email to {email}: {str(e)}")
        # Print to terminal in debug mode if sending fails
        if settings.DEBUG:
            print("\n" + "="*50)
            print(f"[FALLBACK EMAIL PRINT] Subject: {subject}")
            print(f"Recipient: {email}")
            print(f"Content:\n{message}")
            print("="*50 + "\n")
        raise e
