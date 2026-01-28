import json
import os

local_state_path = os.path.expanduser('~') + r'\AppData\Local\Google\Chrome\User Data\Local State'

with open(local_state_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

profiles = data.get('profile', {}).get('info_cache', {})

print("PERFILES DE CHROME:")
print("="*60)
for profile_dir, info in profiles.items():
    name = info.get('name', '')
    gaia_name = info.get('gaia_name', '')
    user_name = info.get('user_name', '')
    print(f"{profile_dir}: {name} | {gaia_name} | {user_name}")
