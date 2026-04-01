"""
Marker Web App — FastAPI Backend
Converts PDFs, DOCX, and images to clean Markdown using Marker + fallbacks.
"""

import os
import uuid
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel

# ── App setup ────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Marker Document Converter",
    description="Convert PDFs, DOCX, and images to clean Markdown",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("uploads")
OUTPUT_DIR = Path("outputs")
UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

SUPPORTED_TYPES = {
    # PDFs
    "application/pdf": ".pdf",
    # Images
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/tiff": ".tiff",
    "image/bmp": ".bmp",
    "image/webp": ".webp",
    # Office
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
}

# ── Models ────────────────────────────────────────────────────────────────────

class ConvertResponse(BaseModel):
    job_id: str
    filename: str
    markdown: str
    word_count: int
    status: str


# ── Conversion helpers ────────────────────────────────────────────────────────

def convert_with_marker(file_path: Path) -> str:
    """Use Marker's Python API to convert a PDF or image to markdown."""
    try:
        from marker.convert import convert_single_pdf
        from marker.models import load_all_models
        model_list = load_all_models()
        full_text, images, out_meta = convert_single_pdf(
            str(file_path), model_list, max_pages=None, langs=None, batch_multiplier=2
        )
        return full_text
    except ImportError:
        pass

    # Fallback: try newer marker API (v1+)
    try:
        from marker.converters.pdf import PdfConverter
        from marker.models import create_model_dict
        from marker.config.parser import ConfigParser

        config = ConfigParser({"output_format": "markdown"})
        converter = PdfConverter(
            config=config.generate_config_dict(),
            artifact_dict=create_model_dict(),
            processor_list=config.get_processors(),
            renderer=config.get_renderer(),
        )
        rendered = converter(str(file_path))
        return rendered.markdown
    except ImportError:
        pass

    # Fallback: use marker CLI
    result = subprocess.run(
        ["marker_single", str(file_path), "--output_dir", str(OUTPUT_DIR), "--output_format", "markdown"],
        capture_output=True, text=True, timeout=300
    )
    if result.returncode != 0:
        raise RuntimeError(f"marker_single failed: {result.stderr}")

    # Locate output file
    stem = file_path.stem
    for md_file in OUTPUT_DIR.rglob(f"{stem}*.md"):
        return md_file.read_text(encoding="utf-8")

    raise RuntimeError("Marker ran but no markdown output found.")


def convert_docx(file_path: Path) -> str:
    """Convert DOCX to markdown using python-docx."""
    try:
        import docx
        doc = docx.Document(str(file_path))
        lines = []
        for para in doc.paragraphs:
            style = para.style.name
            text = para.text.strip()
            if not text:
                lines.append("")
                continue
            if style.startswith("Heading 1"):
                lines.append(f"# {text}")
            elif style.startswith("Heading 2"):
                lines.append(f"## {text}")
            elif style.startswith("Heading 3"):
                lines.append(f"### {text}")
            elif style.startswith("List"):
                lines.append(f"- {text}")
            else:
                lines.append(text)
        return "\n".join(lines)
    except ImportError:
        raise RuntimeError(
            "python-docx not installed. Run: pip install python-docx"
        )


def convert_office_to_pdf(file_path: Path) -> Path:
    """Convert PPTX/XLSX/DOC to PDF using LibreOffice, then pass to Marker."""
    pdf_path = file_path.with_suffix(".pdf")
    result = subprocess.run(
        ["libreoffice", "--headless", "--convert-to", "pdf",
         "--outdir", str(file_path.parent), str(file_path)],
        capture_output=True, text=True, timeout=120
    )
    if result.returncode != 0 or not pdf_path.exists():
        raise RuntimeError(f"LibreOffice conversion failed: {result.stderr}")
    return pdf_path


def run_conversion(file_path: Path, content_type: str) -> str:
    """Route file to the correct converter."""
    suffix = file_path.suffix.lower()

    if suffix == ".docx":
        return convert_docx(file_path)

    if suffix in (".pptx", ".xlsx", ".doc"):
        pdf_path = convert_office_to_pdf(file_path)
        return convert_with_marker(pdf_path)

    # PDF or image → Marker
    return convert_with_marker(file_path)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "service": "marker-app"}


@app.post("/convert", response_model=ConvertResponse)
async def convert_document(file: UploadFile = File(...)):
    """Upload a document and receive clean Markdown."""

    content_type = file.content_type or ""
    filename = file.filename or "document"
    ext = Path(filename).suffix.lower()

    # Accept by extension even if content-type is generic
    allowed_extensions = {".pdf", ".png", ".jpg", ".jpeg", ".tiff", ".bmp",
                          ".webp", ".docx", ".doc", ".pptx", ".xlsx"}
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: '{ext}'. Supported: {', '.join(sorted(allowed_extensions))}"
        )

    job_id = str(uuid.uuid4())[:8]
    save_name = f"{job_id}_{filename}"
    save_path = UPLOAD_DIR / save_name

    try:
        # Save uploaded file
        with save_path.open("wb") as f:
            shutil.copyfileobj(file.file, f)

        # Convert
        markdown = run_conversion(save_path, content_type)

        word_count = len(markdown.split())

        return ConvertResponse(
            job_id=job_id,
            filename=filename,
            markdown=markdown,
            word_count=word_count,
            status="success",
        )

    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Clean up uploaded file after conversion
        if save_path.exists():
            save_path.unlink()


@app.post("/convert/download")
async def convert_and_download(file: UploadFile = File(...)):
    """Upload a document, receive a .md file download."""
    response = await convert_document(file)
    job_id = response.job_id
    stem = Path(response.filename).stem
    md_path = OUTPUT_DIR / f"{stem}_{job_id}.md"
    md_path.write_text(response.markdown, encoding="utf-8")
    return FileResponse(
        path=str(md_path),
        filename=f"{stem}.md",
        media_type="text/markdown",
        background=None,
    )


@app.get("/")
def root():
    return {
        "message": "Marker Document Converter API",
        "docs": "/docs",
        "endpoints": {
            "POST /convert": "Upload a file, receive markdown JSON",
            "POST /convert/download": "Upload a file, download .md file",
            "GET /health": "Health check",
        }
    }
