import json
import mimetypes
import os
from pathlib import Path
from urllib.request import Request, urlopen

import boto3


def content_type(path: Path) -> str:
    if path.suffix.lower() == ".dmg":
        return "application/x-apple-diskimage"
    return mimetypes.guess_type(path.name)[0] or "application/octet-stream"


def purge_cloudflare_cache() -> None:
    cf_token = os.environ.get("CF_API_TOKEN")
    cf_zone = os.environ.get("CF_ZONE_ID")
    if not cf_token or not cf_zone:
        return
    req = Request(
        f"https://api.cloudflare.com/client/v4/zones/{cf_zone}/purge_cache",
        data=json.dumps({"purge_everything": True}).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {cf_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urlopen(req, timeout=30) as resp:
        result = json.loads(resp.read().decode("utf-8"))
    if not result.get("success"):
        raise SystemExit("Cloudflare cache purge failed")
    print(f"Cleared Cloudflare cache for {os.environ['CF_ZONE_NAME']}")


def main() -> None:
    artifacts = Path("artifacts")
    client = boto3.client(
        "s3",
        endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
        region_name="auto",
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    )
    bucket = os.environ["R2_BUCKET"]
    prefix = os.environ["R2_PREFIX"].strip("/")

    for path in sorted(p for p in artifacts.rglob("*") if p.is_file()):
        key = f"{prefix}/{path.name}" if prefix else path.name
        client.upload_file(
            str(path),
            bucket,
            key,
            ExtraArgs={
                "ContentType": content_type(path),
                "ContentDisposition": f'attachment; filename="{path.name}"',
            },
        )
        print(f"Uploaded {path.name} -> s3://{bucket}/{key}")

    purge_cloudflare_cache()


if __name__ == "__main__":
    main()
