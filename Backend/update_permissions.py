import os
import re

inventory_apps = ['inventory', 'purchases', 'suppliers', 'production', 'expenses', 'loans']
ecommerce_apps = ['products', 'orders', 'marketplace', 'subscriptions']

base_dir = r"c:\SharpShop\Backend"

def update_views(app_name, perm_class):
    views_path = os.path.join(base_dir, app_name, "views.py")
    if not os.path.exists(views_path): 
        print(f"Skipping {app_name}, views.py not found.")
        return
    
    with open(views_path, 'r', encoding='utf-8') as f:
        content = f.read()
        
    if perm_class in content:
        print(f"Skipping {app_name}, {perm_class} already in file.")
        return
        
    print(f"Updating {app_name} with {perm_class}...")
    # Add import
    import_stmt = f"from vendors.permissions import {perm_class}"
    
    lines = content.split('\n')
    for i, line in enumerate(lines):
        if line.startswith('from ') or line.startswith('import '):
            lines.insert(i, import_stmt)
            break
    else:
        lines.insert(0, import_stmt)
        
    content = '\n'.join(lines)
        
    # Replace permission_classes = [permissions.IsAuthenticated]
    content = content.replace("[permissions.IsAuthenticated]", f"[permissions.IsAuthenticated, {perm_class}]")
    
    with open(views_path, 'w', encoding='utf-8') as f:
        f.write(content)

for app in inventory_apps:
    update_views(app, "IsInventoryEnabled")
    
for app in ecommerce_apps:
    update_views(app, "IsEcommerceEnabled")

print("Done")
