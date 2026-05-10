import datetime

def generate_next_code(prefix, model_class, field_name):
    """
    Generates a code like INV-001
    """
    base_prefix = f"{prefix}-"
    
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
        
    return f"{base_prefix}{new_number:03d}"
