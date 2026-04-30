import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GeminiService } from './gemini-service.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Multer config — store in memory (no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/tiff',
      'application/pdf',
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: PNG, JPG, WEBP, TIFF, PDF`));
    }
  },
});

// Initialize Gemini service
let geminiService;
try {
  geminiService = new GeminiService(process.env.GEMINI_API_KEY);
  console.log('✅ Gemini service initialized successfully');
} catch (err) {
  console.error('⚠️  ' + err.message);
  console.error('   The server will start, but extraction requests will fail.');
  console.error('   Edit .env and restart to fix this.\n');
}

// Serve static files in production
app.use(express.static(path.join(__dirname, '..', 'dist')));

// ──────────────────────────────────────────────
//  API Routes
// ──────────────────────────────────────────────

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: !!geminiService,
    timestamp: new Date().toISOString(),
  });
});

// Extract tables from uploaded document
app.post('/api/extract', upload.single('document'), async (req, res) => {
  try {
    // Check if Gemini is configured
    if (!geminiService) {
      return res.status(503).json({
        error: 'Gemini API key not configured',
        message: 'Please add your GEMINI_API_KEY to the .env file and restart the server.\nGet a key at: https://aistudio.google.com/apikey',
      });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please upload a document (PNG, JPG, WEBP, TIFF, or PDF)',
      });
    }

    const { buffer, mimetype, originalname, size } = req.file;
    console.log(`📄 Processing: ${originalname} (${(size / 1024).toFixed(1)} KB, ${mimetype})`);

    const startTime = Date.now();

    let result;
    if (mimetype === 'application/pdf') {
      result = await geminiService.extractFromPDF(buffer);
    } else {
      result = await geminiService.extractFromImage(buffer, mimetype);
    }

    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    const tableCount = result.tables ? result.tables.length : 0;
    console.log(`✅ Extracted ${tableCount} table(s) in ${processingTime}s`);

    res.json({
      success: true,
      filename: originalname,
      fileSize: size,
      processingTime: parseFloat(processingTime),
      data: result,
    });

  } catch (err) {
    console.error('❌ Extraction error:', err.message);
    console.error('   Full error:', err);

    // Handle specific Gemini API errors by status code
    const errMsg = err.message || '';
    const statusMatch = errMsg.match(/\[(\d{3})\s/);
    const httpStatus = statusMatch ? parseInt(statusMatch[1]) : null;

    if (httpStatus === 401 || httpStatus === 403 || errMsg.includes('API_KEY_INVALID')) {
      return res.status(401).json({
        error: 'Invalid API Key',
        message: 'Your Gemini API key appears to be invalid. Please check it in the .env file.',
      });
    }

    if (httpStatus === 429) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message: 'Too many requests. Please wait a moment and try again.',
      });
    }

    if (httpStatus === 404) {
      return res.status(500).json({
        error: 'Model not found',
        message: 'The Gemini model is unavailable. ' + errMsg,
      });
    }

    res.status(500).json({
      error: 'Extraction failed',
      message: errMsg || 'An unexpected error occurred during document processing.',
    });
  }
});

// Multer error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'File too large',
        message: 'Maximum file size is 20MB.',
      });
    }
    return res.status(400).json({
      error: 'Upload error',
      message: err.message,
    });
  }
  if (err) {
    return res.status(400).json({
      error: 'Upload error',
      message: err.message,
    });
  }
  next();
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 OCR Table Extractor API running on http://localhost:${PORT}`);
  console.log(`   Frontend dev server: http://localhost:5173\n`);
});
