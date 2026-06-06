import boto3
from botocore.exceptions import ClientError, NoCredentialsError
from config import settings
import uuid

def get_s3_client():
    if not settings.AWS_ACCESS_KEY_ID:
        return None
    return boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION,
    )

async def upload_file_to_s3(file_bytes: bytes, filename: str, content_type: str = "application/pdf") -> dict:
    """Upload file to S3 and return URL and key."""
    s3 = get_s3_client()
    if not s3:
        # Return local placeholder when AWS not configured
        fake_key = f"resumes/{uuid.uuid4()}/{filename}"
        return {"key": fake_key, "url": f"/uploads/{fake_key}", "success": False}
    try:
        key = f"resumes/{uuid.uuid4()}/{filename}"
        s3.put_object(
            Bucket=settings.AWS_S3_BUCKET,
            Key=key,
            Body=file_bytes,
            ContentType=content_type,
        )
        url = f"https://{settings.AWS_S3_BUCKET}.s3.{settings.AWS_REGION}.amazonaws.com/{key}"
        return {"key": key, "url": url, "success": True}
    except (ClientError, NoCredentialsError) as e:
        fake_key = f"resumes/{uuid.uuid4()}/{filename}"
        return {"key": fake_key, "url": None, "success": False, "error": str(e)}

async def delete_file_from_s3(key: str) -> bool:
    s3 = get_s3_client()
    if not s3 or not key:
        return False
    try:
        s3.delete_object(Bucket=settings.AWS_S3_BUCKET, Key=key)
        return True
    except Exception:
        return False
