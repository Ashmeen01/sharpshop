from django.utils import timezone
from datetime import timedelta, time, datetime

def get_date_range(range_type, start_date=None, end_date=None):
    """
    Returns (start_datetime, end_datetime) based on range_type.
    Supported types: week, last_week, month, last_month, year, last_year, custom.
    """
    now = timezone.now()
    today = now.date()
    
    if range_type == 'week':
        start = today - timedelta(days=today.weekday())
        end = today
    elif range_type == 'last_week':
        start = today - timedelta(days=today.weekday() + 7)
        end = start + timedelta(days=6)
    elif range_type == 'month':
        start = today.replace(day=1)
        end = today
    elif range_type == 'last_month':
        last_month_end = today.replace(day=1) - timedelta(days=1)
        start = last_month_end.replace(day=1)
        end = last_month_end
    elif range_type == 'year':
        start = today.replace(month=1, day=1)
        end = today
    elif range_type == 'last_year':
        start = today.replace(year=today.year - 1, month=1, day=1)
        end = today.replace(year=today.year - 1, month=12, day=31)
    elif range_type == 'custom' and start_date and end_date:
        if isinstance(start_date, str):
            start = datetime.strptime(start_date, '%Y-%m-%d').date()
        else:
            start = start_date
            
        if isinstance(end_date, str):
            end = datetime.strptime(end_date, '%Y-%m-%d').date()
        else:
            end = end_date
    elif range_type.isdigit():
        days = int(range_type)
        start = today - timedelta(days=days)
        end = today
    else:
        # Default to current month
        start = today.replace(day=1)
        end = today

    # Convert to aware datetimes
    start_dt = timezone.make_aware(datetime.combine(start, time.min))
    end_dt = timezone.make_aware(datetime.combine(end, time.max))
    
    return start_dt, end_dt
