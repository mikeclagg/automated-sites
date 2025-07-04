import subprocess
import sys

try:
    import regex
except ImportError:
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', 'regex'])

try:
    from transformers import AutoModelForCausalLM
except ImportError:
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', 'transformers'])

print("All necessary packages are installed.")