import os
import shutil
import tempfile
from git import Repo
import time

from .plugins.regex import regex_scan
from .plugins.sca import sca_scan
from .plugins.bandit import bandit_scan
from .plugins.secrets import secrets_scan
from .aggregator import aggregate_findings

def run_scan_sync(
    url: str,
    custom_rules: list = None,
    enable_secret: bool = True,
    enable_dep: bool = True,
    deep_history: bool = False,
    on_progress=None,
):
    temp_dir = tempfile.mkdtemp(prefix="repoguard_scan_")

    def report(msg: str):
        if on_progress:
            try:
                on_progress(msg)
            except Exception:
                pass

    try:
        if url.startswith("http"):
            report(f"Cloning repository ({'full history' if deep_history else 'shallow depth=1'})...")
            clone_kwargs = {} if deep_history else {"depth": 1}
            Repo.clone_from(url, temp_dir, **clone_kwargs)
        else:
            report("Preparing local test scan workspace...")
            time.sleep(0.5)

        findings = []

        report("[Plugin: Regex] Running pattern and custom policy rules...")
        findings.extend(regex_scan(temp_dir, custom_rules=custom_rules))

        if enable_secret:
            report("[Plugin: Entropy] Scanning codebase for high-entropy secrets...")
            findings.extend(secrets_scan(temp_dir))

        if enable_dep:
            report("[Plugin: SCA] Checking dependencies against OSV vulnerability database...")
            findings.extend(sca_scan(temp_dir))

        report("[Plugin: Bandit] Analyzing Python AST for security flaws...")
        findings.extend(bandit_scan(temp_dir))

        report("Aggregating findings and calculating security score...")
        return aggregate_findings(findings)
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)
