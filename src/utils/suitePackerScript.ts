/**
 * Zero-dependency Python 3 packer embedded into exported mono-repo ZIPs so
 * GitHub Actions can assemble and validate the unified Fabric Jar-in-Jar bundle.
 * Kept byte-for-byte identical to scripts/package_suite.py (verified by unit test).
 */
export const PACKAGE_SUITE_SCRIPT = `#!/usr/bin/env python3
"""Packages all compiled Fabric mod JARs into a single Jar-in-Jar bundle.

Validates:
- Exact count of non-source, non-dev mod JARs matches --expected-count
- Every nested JAR contains a valid fabric.mod.json
- Every nested JAR's fabricloader lower bound is compatible with --max-loader
- Final archive passes zipfile.testzip() and lists all nested JARs under META-INF/jars/
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path
from typing import Tuple


def parse_semver_prefix(raw: str) -> Tuple[int, int, int] | None:
    match = re.search(r"(\\d+)\\.(\\d+)(?:\\.(\\d+))?", raw)
    if not match:
        return None
    return (int(match.group(1)), int(match.group(2)), int(match.group(3) or 0))


def check_loader_compat(mod_id: str, depends: dict, max_loader: Tuple[int, int, int]) -> Tuple[int, int, int] | None:
    req = depends.get("fabricloader")
    if not isinstance(req, str):
        return None
    highest: Tuple[int, int, int] | None = None
    # Reject hard lower bounds like ">=0.20.1" or "^0.20.1" above max_loader.
    for token in re.split(r"\\s+|\\|\\|", req.strip()):
        if token.startswith(">=") or token.startswith("^") or token.startswith("~"):
            ver = parse_semver_prefix(token)
            if ver and ver > max_loader:
                raise SystemExit(
                    f"ERROR: Mod '{mod_id}' requires fabricloader '{req}', "
                    f"which exceeds allowed loader {'.'.join(map(str, max_loader))}."
                )
            if ver and (highest is None or ver > highest):
                highest = ver
    return highest


def collect_mod_jars(input_dir: Path) -> list[Path]:
    excluded_suffixes = ("-sources.jar", "-dev.jar", "-javadoc.jar")
    found: list[Path] = []
    for path in sorted(input_dir.rglob("*.jar")):
        name = path.name
        if name.endswith(excluded_suffixes):
            continue
        found.append(path)
    # Deduplicate by filename in case artifacts download into nested folders
    by_name: dict[str, Path] = {}
    for p in found:
        if p.name in by_name:
            raise SystemExit(f"ERROR: Duplicate mod JAR filename detected: {p.name}")
        by_name[p.name] = p
    return [by_name[k] for k in sorted(by_name)]


def package_suite(
    input_dir: Path,
    output_path: Path,
    expected_count: int,
    version: str,
    suite_id: str,
    suite_name: str,
    min_loader: str,
    max_loader_str: str,
    mc_version: str,
    java_version: str,
    icon_path: Path | None,
) -> dict:
    jars = collect_mod_jars(input_dir)
    if len(jars) != expected_count:
        names = ", ".join(p.name for p in jars) or "(none)"
        raise SystemExit(
            f"ERROR: Expected {expected_count} mod JARs in {input_dir}, "
            f"found {len(jars)}: {names}"
        )

    max_loader = parse_semver_prefix(max_loader_str) or (0, 19, 5)
    effective_min_loader = parse_semver_prefix(min_loader) or (0, 18, 4)
    nested_entries: list[dict[str, str]] = []
    bundled_ids: list[str] = []
    bundled_names: list[str] = []

    for jar_path in jars:
        with zipfile.ZipFile(jar_path, "r") as zf:
            try:
                raw_meta = zf.read("fabric.mod.json")
            except KeyError as exc:
                raise SystemExit(f"ERROR: {jar_path.name} is missing fabric.mod.json") from exc
            try:
                meta = json.loads(raw_meta.decode("utf-8"))
            except Exception as exc:
                raise SystemExit(f"ERROR: {jar_path.name} has invalid fabric.mod.json: {exc}") from exc

            mod_id = str(meta.get("id") or "").strip()
            if not mod_id:
                raise SystemExit(f"ERROR: {jar_path.name} fabric.mod.json has empty 'id'")
            if mod_id in bundled_ids:
                raise SystemExit(f"ERROR: Duplicate mod ID '{mod_id}' across nested JARs")
            depends = meta.get("depends") if isinstance(meta.get("depends"), dict) else {}
            nested_min = check_loader_compat(mod_id, depends, max_loader)
            if nested_min and nested_min > effective_min_loader:
                effective_min_loader = nested_min

            bundled_ids.append(mod_id)
            bundled_names.append(str(meta.get("name") or mod_id))
            nested_entries.append({"file": f"META-INF/jars/{jar_path.name}"})

    effective_min_str = ".".join(map(str, effective_min_loader))
    has_icon = bool(icon_path and icon_path.is_file())
    outer_manifest: dict = {
        "schemaVersion": 1,
        "id": suite_id,
        "version": version,
        "name": suite_name,
        "description": (
            f"Unified Fabric {mc_version} Jar-in-Jar bundle containing {len(jars)} mods: "
            + ", ".join(bundled_names)
            + "."
        ),
        "authors": ["VillagerMod Studio"],
        "license": "MIT",
        "environment": "*",
        "depends": {
            "fabricloader": f">={effective_min_str}",
            "minecraft": f"~{mc_version}",
            "java": f">={java_version}",
            "fabric-api": "*",
        },
        "jars": nested_entries,
    }
    if has_icon:
        outer_manifest["icon"] = f"assets/{suite_id}/icon.png"

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output_path, "w") as out_zf:
        out_zf.writestr(
            "META-INF/MANIFEST.MF",
            "Manifest-Version: 1.0\\r\\n",
            compress_type=zipfile.ZIP_DEFLATED,
        )
        out_zf.writestr(
            "fabric.mod.json",
            json.dumps(outer_manifest, indent=2) + "\\n",
            compress_type=zipfile.ZIP_DEFLATED,
        )
        if has_icon and icon_path is not None:
            out_zf.write(
                icon_path,
                arcname=f"assets/{suite_id}/icon.png",
                compress_type=zipfile.ZIP_DEFLATED,
            )
        # Store nested JARs uncompressed (ZIP_STORED) per Fabric Loader best practice.
        for jar_path in jars:
            out_zf.write(
                jar_path,
                arcname=f"META-INF/jars/{jar_path.name}",
                compress_type=zipfile.ZIP_STORED,
            )

    # Verify final archive integrity
    with zipfile.ZipFile(output_path, "r") as check_zf:
        bad = check_zf.testzip()
        if bad is not None:
            raise SystemExit(f"ERROR: Output JAR failed CRC check on entry: {bad}")
        parsed = json.loads(check_zf.read("fabric.mod.json").decode("utf-8"))
        names = set(check_zf.namelist())
        for entry in parsed["jars"]:
            if entry["file"] not in names:
                raise SystemExit(f"ERROR: Missing nested entry in output JAR: {entry['file']}")

    print(
        f"Packaged {len(jars)} mods into {output_path} "
        f"({output_path.stat().st_size} bytes): {', '.join(bundled_ids)}"
    )
    return outer_manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Bundle Fabric mod JARs into a single Jar-in-Jar archive.")
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--expected-count", type=int, default=11)
    parser.add_argument("--version", default="1.0.0")
    parser.add_argument("--suite-id", default="villagermod_suite")
    parser.add_argument("--suite-name", default="VillagerMod Suite (All 11 Mods)")
    parser.add_argument("--min-loader", default="0.18.4")
    parser.add_argument("--max-loader", default="0.19.5")
    parser.add_argument("--mc-version", default="26.2")
    parser.add_argument("--java-version", default="25")
    parser.add_argument("--icon", type=Path, default=None)
    args = parser.parse_args()

    package_suite(
        input_dir=args.input_dir,
        output_path=args.output,
        expected_count=args.expected_count,
        version=args.version,
        suite_id=args.suite_id,
        suite_name=args.suite_name,
        min_loader=args.min_loader,
        max_loader_str=args.max_loader,
        mc_version=args.mc_version,
        java_version=args.java_version,
        icon_path=args.icon,
    )


if __name__ == "__main__":
    main()
`;
