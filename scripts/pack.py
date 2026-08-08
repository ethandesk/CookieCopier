import argparse
import json
import re
import shutil
import sys
import zipfile
from pathlib import Path


VERSION_PATTERN = re.compile(r"^[0-9]+(?:\.[0-9]+){0,3}$")
ZIP_NAME = "Cookie工具.zip"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="打包 Cookie 工具浏览器扩展")
    parser.add_argument("--version", help="扩展版本号，例如 2.2.0")
    return parser.parse_args()


def read_manifest(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def validate_version(version: str) -> str:
    version = version.strip()
    if not VERSION_PATTERN.fullmatch(version):
        raise ValueError(
            "版本号需包含 1-4 段数字，每段范围为 0-65535，例如 1.0 或 2.2.0"
        )

    if any(int(part) > 65535 for part in version.split(".")):
        raise ValueError(
            "版本号需包含 1-4 段数字，每段范围为 0-65535，例如 1.0 或 2.2.0"
        )
    return version


def write_manifest(path: Path, manifest: dict) -> None:
    content = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    path.write_text(content, encoding="utf-8")


def create_zip(source_dir: Path, zip_path: Path) -> int:
    file_count = 0
    with zipfile.ZipFile(
        zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9
    ) as archive:
        for file_path in sorted(source_dir.rglob("*")):
            if file_path.is_file():
                archive.write(file_path, file_path.relative_to(source_dir).as_posix())
                file_count += 1
    return file_count


def main() -> int:
    args = parse_args()
    root = Path(__file__).resolve().parent.parent
    source_dir = root / "src"
    staging_dir = root / ".staging"
    dist_dir = root / "dist"
    source_manifest_path = source_dir / "manifest.json"
    zip_path = dist_dir / ZIP_NAME

    if not source_manifest_path.is_file():
        raise FileNotFoundError(f"找不到扩展清单：{source_manifest_path}")

    manifest = read_manifest(source_manifest_path)
    current_version = str(manifest.get("version", ""))
    requested_version = args.version
    if requested_version is None:
        print(f"当前版本：{current_version}")
        requested_version = input("请输入新版本号：")
    version = validate_version(requested_version)

    manifest["version"] = version
    write_manifest(source_manifest_path, manifest)

    if staging_dir.exists():
        shutil.rmtree(staging_dir)

    try:
        shutil.copytree(source_dir, staging_dir)
        dist_dir.mkdir(parents=True, exist_ok=True)
        if zip_path.exists():
            zip_path.unlink()
        file_count = create_zip(staging_dir, zip_path)
    finally:
        if staging_dir.exists():
            shutil.rmtree(staging_dir)

    print()
    print(f"打包完成！版本：{version}")
    print(f"文件数量：{file_count}")
    print(f"安装文件：{zip_path}")
    print("安装方式：打开 chrome://extensions 或 edge://extensions，开启开发者模式后拖入 ZIP")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"打包失败：{error}", file=sys.stderr)
        raise SystemExit(1)
