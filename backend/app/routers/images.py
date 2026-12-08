from pathlib import Path
import re
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR
from app.core.deps import require_admin, require_csrf
from app.db.database import get_db
from app.db.models import UploadedImage, User

router = APIRouter(prefix="/api/images", tags=["Images"])

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MEDIA_COVERS_DIR = BACKEND_DIR / "media" / "book_covers"


@router.post(
    "/upload",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
async def upload_cover_image(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict[str, str | int]:
    """Save an imported book cover to both backend/media/book_covers/ and PostgreSQL."""
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Please upload a PNG, JPG, WEBP, or GIF image.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size exceeds the 5 MB limit.",
        )

    ext = ALLOWED_IMAGE_TYPES[file.content_type]
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "-", Path(file.filename or "cover").stem)[:40]
    local_filename = f"{safe_stem}-{uuid.uuid4().hex[:8]}{ext}"
    MEDIA_COVERS_DIR.mkdir(parents=True, exist_ok=True)
    (MEDIA_COVERS_DIR / local_filename).write_bytes(raw_bytes)

    image_record = UploadedImage(
        filename=local_filename,
        content_type=file.content_type,
        data=raw_bytes,
    )
    db.add(image_record)
    db.commit()
    db.refresh(image_record)

    return {
        "id": image_record.id,
        "url": f"/media/book_covers/{local_filename}",
    }


@router.get("/{image_id}")
def get_uploaded_image(
    image_id: int,
    db: Session = Depends(get_db),
) -> Response:
    """Serve a stored book cover image from PostgreSQL."""
    image_record = db.get(UploadedImage, image_id)
    if image_record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")

    return Response(
        content=image_record.data,
        media_type=image_record.content_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )
