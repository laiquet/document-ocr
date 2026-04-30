# 📊 TableVision

**AI-powered OCR web app that extracts tabular data from any document.**

Upload financial documents, invoices, bank statements, receipts, tax forms, or any file with tables — get structured, editable data you can export to CSV, Excel, or JSON in seconds.

![TableVision Screenshot](https://img.shields.io/badge/Powered_by-Gemini_2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)

---

## ✨ Features

- **AI-Powered Extraction** — Uses Google Gemini 2.5 Flash for intelligent document understanding (not basic OCR)
- **Multi-Page PDF Support** — Analyzes every page and tags extracted tables by page number
- **Drag & Drop Upload** — Supports PDF, PNG, JPG, WEBP, and TIFF (up to 20MB)
- **Editable Tables** — Double-click any cell to correct values before exporting
- **Multi-Format Export** — Download as CSV, Excel (XLSX), JSON, or copy to clipboard
- **Document Intelligence** — Auto-detects document type, provides summaries and metadata
- **Premium Dark UI** — Glassmorphic design with smooth animations and responsive layout

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vite + Vanilla JS + CSS |
| Backend | Node.js + Express |
| AI Engine | Google Gemini 2.5 Flash |
| Export | SheetJS (Excel), PapaParse (CSV) |

## 🚀 Quick Start

### 1. Clone & Install

```bash
cd OCR
npm install
```

### 2. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click **Create API Key** (sign in with your Google account)
3. Copy the key

### 3. Configure

Open `.env` and replace the placeholder with your key:

```env
GEMINI_API_KEY=your_actual_api_key_here
```

### 4. Run

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

> The free tier provides 15 requests/minute — plenty for personal use and development.

## 📁 Project Structure

```
OCR/
├── server/
│   ├── server.js              # Express API (POST /api/extract)
│   └── gemini-service.js      # Gemini AI integration & prompting
├── src/
│   ├── index.html             # Application shell
│   ├── css/
│   │   └── index.css          # Design system (dark theme, glassmorphism)
│   └── js/
│       ├── app.js             # Main orchestrator & state management
│       ├── upload.js           # Drag-and-drop file upload
│       ├── extractor.js        # Backend API communication
│       ├── table-renderer.js   # Interactive table rendering & editing
│       └── export.js           # CSV, Excel, JSON, clipboard export
├── package.json
├── vite.config.js
├── .env                        # API key configuration
└── .gitignore
```

## 🔧 How It Works

1. **Upload** — User drops a document (image or PDF) onto the upload zone
2. **Process** — The file is sent to the Express backend via `POST /api/extract`
3. **Extract** — Backend sends the document to Gemini 2.5 Flash with a structured extraction prompt
4. **Return** — Gemini returns JSON with all detected tables, headers, rows, and metadata
5. **Display** — Frontend renders interactive, editable tables with page badges
6. **Export** — User downloads results as CSV, Excel, JSON, or copies to clipboard

## 📋 API

### `POST /api/extract`

Upload a document for table extraction.

**Request:** `multipart/form-data` with `document` field

**Response:**
```json
{
  "success": true,
  "filename": "invoice.pdf",
  "processingTime": 3.42,
  "data": {
    "document_type": "Invoice",
    "document_summary": "Invoice #1234 from Acme Corp",
    "tables": [
      {
        "title": "Line Items",
        "page_number": 1,
        "headers": ["Description", "Qty", "Unit Price", "Total"],
        "rows": [["Widget A", "10", "$5.00", "$50.00"]],
        "row_count": 1,
        "column_count": 4
      }
    ]
  }
}
```

### `GET /api/health`

Check server and API key status.

## 📄 Supported Document Types

- Invoices & Purchase Orders
- Bank Statements
- Balance Sheets & Income Statements
- Tax Forms
- Receipts
- Any document with tabular data

## 📝 License

MIT
