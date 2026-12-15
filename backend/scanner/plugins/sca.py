import os
import json
import requests
from concurrent.futures import ThreadPoolExecutor

SKIP_DIRS = {'.git', 'node_modules', 'dist', 'build', 'venv', '.venv', '__pycache__', '.next', 'vendor'}

def _fetch_vuln_detail(vuln_id: str):
    try:
        resp = requests.get(f"https://api.osv.dev/v1/vulns/{vuln_id}", timeout=4)
        if resp.status_code == 200:
            return resp.json()
    except Exception:
        pass
    return None

def query_osv_batch(packages: list):
    """
    Query OSV.dev in a single batch HTTP call instead of N sequential requests.
    packages: list of dicts {"name": str, "version": str, "ecosystem": str}
    Returns list of vuln lists aligned with `packages`.
    """
    if not packages:
        return []
    queries = [
        {"package": {"name": p["name"], "ecosystem": p["ecosystem"]}, "version": p["version"]}
        for p in packages
    ]
    try:
        resp = requests.post("https://api.osv.dev/v1/querybatch", json={"queries": queries}, timeout=8)
        if resp.status_code != 200:
            return [[] for _ in packages]
        results = resp.json().get("results", [])

        # Collect unique vuln IDs to fetch summary/aliases concurrently (cap to 25)
        unique_ids = []
        seen = set()
        for r in results:
            for v in r.get("vulns", []):
                vid = v.get("id")
                if vid and vid not in seen:
                    seen.add(vid)
                    unique_ids.append(vid)
                if len(unique_ids) >= 25:
                    break

        details_map = {}
        if unique_ids:
            with ThreadPoolExecutor(max_workers=8) as pool:
                for vid, detail in zip(unique_ids, pool.map(_fetch_vuln_detail, unique_ids)):
                    if detail:
                        details_map[vid] = detail

        hydrated = []
        for r in results:
            vulns = []
            for v in r.get("vulns", []):
                vid = v.get("id")
                vulns.append(details_map.get(vid, v))
            hydrated.append(vulns)
        return hydrated
    except Exception as e:
        print(f"OSV batch query error: {e}")
        return [[] for _ in packages]

def sca_scan(repo_path: str):
    findings = []
    pending_packages = []

    for root, dirs, files in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]

        if 'package.json' in files:
            filepath = os.path.join(root, 'package.json')
            rel_path = os.path.relpath(filepath, repo_path).replace('\\', '/')
            try:
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                data = json.loads(content)
                all_deps = {**data.get("dependencies", {}), **data.get("devDependencies", {})}
                content_lines = content.split('\n')

                for pkg, ver in all_deps.items():
                    if not isinstance(ver, str):
                        continue
                    clean_ver = ver.replace('^', '').replace('~', '').replace('>', '').replace('<', '').replace('=', '').strip()
                    if not clean_ver or clean_ver == '*' or clean_ver.startswith(('git', 'http', 'file:', 'workspace:')):
                        continue

                    line_num = 1
                    for i, line in enumerate(content_lines):
                        if f'"{pkg}"' in line:
                            line_num = i + 1
                            break

                    pending_packages.append({
                        "name": pkg,
                        "version": clean_ver,
                        "raw_ver": ver,
                        "ecosystem": "npm",
                        "file": rel_path,
                        "line": line_num,
                        "match": f'"{pkg}": "{ver}"'
                    })
            except Exception as e:
                print(f"Error parsing {filepath}: {e}")

        if 'requirements.txt' in files:
            filepath = os.path.join(root, 'requirements.txt')
            rel_path = os.path.relpath(filepath, repo_path).replace('\\', '/')
            try:
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    lines = f.readlines()
                for i, line in enumerate(lines):
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue
                    if '==' in line:
                        pkg, ver = line.split('==', 1)
                    elif '>=' in line:
                        pkg, ver = line.split('>=', 1)
                    else:
                        continue
                    pkg = pkg.strip()
                    ver = ver.strip().split(',')[0].split(';')[0].strip()
                    if not pkg or not ver:
                        continue

                    pending_packages.append({
                        "name": pkg,
                        "version": ver,
                        "raw_ver": ver,
                        "ecosystem": "PyPI",
                        "file": rel_path,
                        "line": i + 1,
                        "match": line[:80]
                    })
            except Exception as e:
                print(f"Error parsing {filepath}: {e}")

    # Batch query OSV in chunks of 100
    for idx in range(0, len(pending_packages), 100):
        chunk = pending_packages[idx:idx + 100]
        vulns_per_pkg = query_osv_batch(chunk)
        for pkg_info, vulns in zip(chunk, vulns_per_pkg):
            for vuln in vulns[:5]:  # cap per package to prevent noisy flood
                cve_id = vuln.get("id", "Unknown CVE")
                aliases = vuln.get("aliases", [])
                if aliases:
                    cve_id += f" ({aliases[0]})"
                summary = vuln.get("summary") or vuln.get("details", "Vulnerable Dependency")[:120]

                # Extract fixed version from OSV affected ranges if present
                fixed_ver = "Latest stable"
                for aff in vuln.get("affected", []):
                    for rng in aff.get("ranges", []):
                        for ev in rng.get("events", []):
                            if ev.get("fixed"):
                                fixed_ver = f">= {ev['fixed']}"
                                break

                findings.append({
                    'file': pkg_info['file'],
                    'line': pkg_info['line'],
                    'match': pkg_info['match'],
                    'package': pkg_info['name'],
                    'version': pkg_info['version'],
                    'fixedIn': fixed_ver,
                    'cveId': cve_id,
                    'type': f'SCA Vulnerability: {cve_id} - {summary}',
                    'severity': 'HIGH'
                })

    return findings
