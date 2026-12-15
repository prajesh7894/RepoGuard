import os
import math
import re

SKIP_DIRS = {'.git', 'node_modules', 'dist', 'build', 'venv', '.venv', '__pycache__', '.next', 'coverage', 'vendor'}
SKIP_EXTS = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.pdf', '.zip', '.tar', '.gz', '.woff', '.woff2', '.min.js', '.min.css', '.map', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml')
MAX_FILE_BYTES = 512 * 1024

def shannon_entropy(data: str) -> float:
    """Calculates the Shannon entropy of a string."""
    if not data:
        return 0
    entropy = 0
    for x in set(data):
        p_x = float(data.count(x)) / len(data)
        entropy += - p_x * math.log2(p_x)
    return entropy

def secrets_scan(repo_path: str):
    """
    Scans files for high-entropy strings (e.g., base64 or hex encoded tokens)
    that might be un-patterned secrets.
    """
    findings = []
    token_pattern = re.compile(r'\b[a-zA-Z0-9_\-\+]{20,128}\b')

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
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    for i, line in enumerate(f):
                        for match in token_pattern.findall(line):
                            entropy = shannon_entropy(match)
                            if entropy > 4.5:
                                findings.append({
                                    'file': rel_path,
                                    'line': i + 1,
                                    'match': f"{match[:10]}... (Entropy: {entropy:.2f})",
                                    'type': 'High Entropy String (Potential Secret)',
                                    'severity': 'HIGH'
                                })
                                if len(findings) >= 150:
                                    return findings
            except Exception:
                pass
    return findings
