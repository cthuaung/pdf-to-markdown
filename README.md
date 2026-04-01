# ◈ PDF to Markdown

A self-hosted web app that converts **PDFs, DOCX, PPTX, XLSX, and images** into clean Markdown — powered by [Marker](https://github.com/datalab-to/marker), FastAPI, and React.

![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-green?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## What It Does

Drop any document into the browser UI → get clean, structured Markdown back instantly. Powered by Marker's ML engine for high-quality layout-aware extraction (tables, headings, code blocks, equations).

**Supported inputs:** PDF · DOCX · PPTX · XLSX · PNG · JPG · TIFF · WebP · BMP

---

## Quick Start

### 1. Requirements

- Python 3.10+
- Node.js 18+
- pip + npm

### 2. Install Marker

```bash
pip install marker-pdf
```

> ⚠️ Marker downloads ML models (~3–5 GB) on first run. GPU (CUDA/MPS) is optional but speeds things up significantly.

### 3. Clone & Run

```bash
git clone https://github.com/cthuaung/pdf-to-markdown.git
cd pdf-to-markdown

chmod +x start.sh
./start.sh
```

Open **http://localhost:5173** in your browser. Done.

---

## Manual Setup

If you prefer to run services separately:

**Backend (FastAPI):**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend (React):**
```bash
cd frontend
npm install
npm run dev
```

---

## How to Use

### Browser UI

1. Go to **http://localhost:5173**
2. Drag and drop your file — or click **Browse files**
3. Click **⚡ Convert to Markdown**
4. Wait for conversion (large PDFs may take 30–90 seconds)
5. Switch between **Preview** (rendered) and **{ } Raw** (plain markdown)
6. Click **⎘ Copy** to copy to clipboard, or **↓ Download .md** to save the file

### API (curl)

Convert a file and get JSON back:
```bash
curl -X POST http://localhost:8000/convert \
  -F "file=@your-document.pdf"
```

Response:
```json
{
  "job_id": "a1b2c3d4",
  "filename": "your-document.pdf",
  "markdown": "# Your Document\n\n...",
  "word_count": 1842,
  "status": "success"
}
```

Download a `.md` file directly:
```bash
curl -X POST http://localhost:8000/convert/download \
  -F "file=@your-document.pdf" \
  -o output.md
```

### API Docs

Visit **http://localhost:8000/docs** for the interactive Swagger UI.

---

## File Type Routing

| Format | Converter |
|--------|-----------|
| PDF | Marker ML engine |
| PNG, JPG, TIFF, WebP, BMP | Marker OCR + layout |
| DOCX | python-docx (heading/list aware) |
| PPTX, XLSX, DOC | LibreOffice → PDF → Marker |

> **Note:** PPTX/XLSX/DOC conversion requires [LibreOffice](https://www.libreoffice.org/download/download/) to be installed.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | API info |
| `GET` | `/health` | Health check |
| `POST` | `/convert` | Upload file → JSON with markdown |
| `POST` | `/convert/download` | Upload file → download `.md` |
| `GET` | `/docs` | Swagger UI |

---

## Project Structure

```
pdf-to-markdown/
├── backend/
│   ├── main.py           ← FastAPI app (conversion logic)
│   ├── requirements.txt  ← Python dependencies
│   ├── uploads/          ← Temp uploads (auto-deleted after conversion)
│   └── outputs/          ← Converted files
├── frontend/
│   ├── src/
│   │   ├── App.jsx       ← Main UI (drag-drop, preview, download)
│   │   ├── main.jsx      ← Entry point
│   │   └── index.css     ← Global styles
│   ├── index.html
│   ├── package.json
│   └── vite.config.js    ← Proxies /convert → :8000
├── start.sh              ← One-command launcher
└── README.md
```

---

## Extending

Ideas for what to build on top:

- **n8n workflow** — call `/convert` from an HTTP node to auto-process incoming documents
- **Batch mode** — queue multiple files and process in order
- **History** — store past conversions in SQLite with search
- **Auth** — add an API key header for access control
- **Obsidian sync** — auto-save converted `.md` files to your vault
- **Docker** — containerize for easy deployment anywhere

---

## Dependencies

- [marker-pdf](https://github.com/datalab-to/marker) — ML-based document conversion
- [FastAPI](https://fastapi.tiangolo.com/) — Python web framework
- [python-docx](https://python-docx.readthedocs.io/) — DOCX parsing
- [React](https://react.dev/) + [Vite](https://vitejs.dev/) — Frontend
- [react-markdown](https://github.com/remarkjs/react-markdown) — Markdown rendering

---

## License

MIT — use it, modify it, ship it.
