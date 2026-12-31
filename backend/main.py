from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from PIL import Image
import io
from quota import check_and_increment

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://frontend-iota-ashen-gut1g9xmod.vercel.app"],  # Replace with your production domain before deployment
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def strip_metadata(raw: bytes) -> bytes:
    """Reopen and re-encode the image without explicitly preserving EXIF or ICC metadata."""
    img = Image.open(io.BytesIO(raw))
    out = io.BytesIO()

    # Save PNG images with optimization; convert all other formats to high-quality JPEG.
    if img.format == "PNG":
        img.save(out, format="PNG", optimize=True)
    else:
        img.save(out, format="JPEG", quality=95, optimize=True)

    return out.getvalue()


@app.post("/process")
async def process_image(
    file: UploadFile = File(...),
    user_id: str = Form("anonymous"),
):
    # Check the user's daily processing quota and increment usage.
    if not check_and_increment(user_id):
        raise HTTPException(status_code=429, detail="Daily limit reached")

    raw = await file.read()

    # Reject files larger than 50 MB.
    if len(raw) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")

    try:
        # Process the image and remove metadata through re-encoding.
        cleaned = strip_metadata(raw)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

    # Return PNG for PNG uploads; all other supported inputs are returned as JPEG.
    ext = "png" if file.filename.lower().endswith(".png") else "jpg"

    return Response(
        content=cleaned,
        media_type=f"image/{ext}",
        headers={"Content-Disposition": f'attachment; filename="cleaned.{ext}"'},
    )


@app.get("/health")
def health():
    # Confirm that the backend API is running.
    return {"ok": True}