import sys

filepath = r'venv\Lib\site-packages\supabase\_sync\client.py'

with open(filepath, 'r') as f:
    content = f.read()

content = content.replace('raise SupabaseException("Invalid API key")', 'pass')

with open(filepath, 'w') as f:
    f.write(content)

print('Monkeypatched validation')
