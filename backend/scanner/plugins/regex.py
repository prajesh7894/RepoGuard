import os
import re

SKIP_DIRS = {'.git', 'node_modules', 'dist', 'build', 'venv', '.venv', '__pycache__', '.next', 'coverage', 'vendor'}
SKIP_EXTS = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.pdf', '.zip', '.tar', '.gz', '.woff', '.woff2', '.ttf', '.eot', '.min.js', '.min.css', '.map', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml')
MAX_FILE_BYTES = 512 * 1024

SECRET_PATTERNS = [
    r'AKIA[0-9A-Z]{16}', # AWS Access Key
    r'(?i)github_pat_[a-zA-Z0-9]{22}_[a-zA-Z0-9]{59}', # GitHub PAT
    r'(?i)bearer\s+[a-zA-Z0-9\-\._~+/]+=*', # Generic Bearer Token
    r'(?i)password\s*=\s*[\'"][^\'"]+[\'"]', # Password assignment
    r'sk_live_[0-9a-zA-Z]{24}', # Stripe Secret Key
    r'xox[baprs]-[0-9a-zA-Z]{10,48}', # Slack Token
    r'AIza[0-9A-Za-z-_]{35}', # Google API Key
    r'SK[0-9a-fA-F]{32}', # Twilio API Key
    r'-----BEGIN (RSA|OPENSSH|DSA|EC|PGP) PRIVATE KEY-----', # Private Keys
    r'(?i)mongodb(?:\+srv)?:\/\/[^\s]+', # MongoDB URIs
    r'(?i)postgres(ql)?:\/\/[^\s]+', # PostgreSQL URIs
    r'(?i)mysql:\/\/[^\s]+', # MySQL URIs
    r'(?i)rediss?:\/\/[^\s]+', # Redis URIs
    r'(?i)amqps?:\/\/[^\s]+', # RabbitMQ/AMQP URIs
    r'(?i)api_?key\s*[:=]\s*[\'"][a-zA-Z0-9_\-]{16,}[\'"]', # Generic API key assignment
    r'(?i)secret_?key\s*[:=]\s*[\'"][a-zA-Z0-9_\-]{16,}[\'"]', # Generic Secret key assignment
    r'(?i)client_?secret\s*[:=]\s*[\'"][a-zA-Z0-9_\-]{16,}[\'"]', # OAuth client secret
]

PYTHON_PATTERNS = [
    (r'(?i)(app\.run\s*\(.*debug\s*=\s*True|DEBUG\s*=\s*True)', 'Debug Mode Enabled (Info Leak)', 'HIGH'),
    (r'pickle\.(loads?)\s*\(', 'Insecure Deserialization (pickle)', 'CRITICAL'),
    (r'yaml\.load\s*\(\s*[^,]+(,\s*Loader\s*=\s*yaml\.Loader)?\s*\)', 'Insecure Deserialization (yaml)', 'CRITICAL'),
    (r'\beval\s*\(', 'Arbitrary Code Execution (eval)', 'HIGH'),
    (r'\bexec\s*\(', 'Arbitrary Code Execution (exec)', 'HIGH'),
    (r'(os\.system|subprocess\.(Popen|call|run))\s*\(\s*.*shell\s*=\s*True', 'Command Injection (shell=True)', 'CRITICAL'),
    (r'hashlib\.md5\s*\(', 'Use of Weak Hash (MD5)', 'MEDIUM'),
    (r'hashlib\.sha1\s*\(', 'Use of Weak Hash (SHA-1)', 'MEDIUM'),
    (r'urllib\.urlopen\s*\(', 'Possible SSRF (urllib)', 'MEDIUM'),
]

JS_PATTERNS = [
    (r'eval\s*\(', 'Arbitrary Code Execution (eval)', 'HIGH'),
    (r'setTimeout\s*\(\s*[\'"`]', 'Arbitrary Code Execution (setTimeout with string)', 'HIGH'),
    (r'setInterval\s*\(\s*[\'"`]', 'Arbitrary Code Execution (setInterval with string)', 'HIGH'),
    (r'innerHTML\s*=', 'Potential XSS (innerHTML assignment)', 'HIGH'),
    (r'dangerouslySetInnerHTML', 'Potential XSS (React dangerouslySetInnerHTML)', 'HIGH'),
    (r'document\.write\s*\(', 'Potential XSS (document.write)', 'HIGH'),
    (r'require\s*\(\s*\'child_process\'\s*\)\.exec\s*\(', 'Command Injection (child_process.exec)', 'CRITICAL'),
    (r'console\.(log|debug|info)\s*\(\s*.*(password|secret|token|key)', 'Sensitive Data Logging', 'MEDIUM'),
    (r'res\.send\s*\(\s*req\.query\.', 'Reflected XSS (Express)', 'HIGH'),
]

COMPILED_SECRETS = [re.compile(p) for p in SECRET_PATTERNS]
COMPILED_PYTHON = [(re.compile(p), d, s) for p, d, s in PYTHON_PATTERNS]
COMPILED_JS = [(re.compile(p), d, s) for p, d, s in JS_PATTERNS]

def regex_scan(repo_path: str, custom_rules: list = None):
    if custom_rules is None:
        custom_rules = []

    compiled_custom = []
    for rule in custom_rules:
        try:
            compiled_custom.append((re.compile(rule['pattern']), rule['name'], rule['severity']))
        except re.error:
            pass

    findings = []
    for root, dirs, files in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]

        for file in files:
            if file.endswith(SKIP_EXTS):
                continue
            filepath = os.path.join(root, file)
            try:
                if os.path.getsize(filepath) > MAX_FILE_BYTES:
                    continue
                rel_path = os.path.relpath(filepath, repo_path).replace('\\', '/')
                is_py = file.endswith('.py')
                is_js = file.endswith(('.js', '.ts', '.jsx', '.tsx'))

                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    for i, line in enumerate(f):
                        for pattern in COMPILED_SECRETS:
                            if pattern.search(line):
                                findings.append({
                                    'file': rel_path,
                                    'line': i + 1,
                                    'match': line.strip()[:100],
                                    'type': 'Hardcoded Secret',
                                    'severity': 'CRITICAL'
                                })

                        for pattern, name, severity in compiled_custom:
                            if pattern.search(line):
                                findings.append({
                                    'file': rel_path,
                                    'line': i + 1,
                                    'match': line.strip()[:100],
                                    'type': name,
                                    'severity': severity
                                })

                        if is_py:
                            for pattern, desc, severity in COMPILED_PYTHON:
                                if pattern.search(line):
                                    findings.append({
                                        'file': rel_path,
                                        'line': i + 1,
                                        'match': line.strip()[:100],
                                        'type': desc,
                                        'severity': severity
                                    })

                        if is_js:
                            for pattern, desc, severity in COMPILED_JS:
                                if pattern.search(line):
                                    findings.append({
                                        'file': rel_path,
                                        'line': i + 1,
                                        'match': line.strip()[:100],
                                        'type': desc,
                                        'severity': severity
                                    })
                        if len(findings) >= 300:
                            return findings
            except Exception:
                pass
    return findings
