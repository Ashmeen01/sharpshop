import datetime

def generate_next_code(prefix, model_class, field_name):
    """
    Generates a code like PRE-20240428-0001
    """
    today = datetime.date.today().strftime('%Y%m%d')
    base_prefix = f"{prefix}-{today}-"
    
    last_instance = model_class.objects.filter(**{f"{field_name}__startswith": base_prefix}).order_by('-id').first()
    
    if last_instance:
        last_code = getattr(last_instance, field_name)
        try:
            last_number = int(last_code.split('-')[-1])
            new_number = last_number + 1
        except (ValueError, IndexError):
            new_number = 1
    else:
        new_number = 1
        
    return f"{base_prefix}{new_number:04d}"
