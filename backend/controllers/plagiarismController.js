const { generateJson } = require('../utils/gemini');
const extractText = require('../utils/extractText');
const multer = require('multer');

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'text/plain',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only text, PDF, and Word documents are allowed.'), false);
    }
};

const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// Middleware for file upload
exports.uploadMiddleware = (req, res, next) => {
    upload.single('document')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ msg: err.message, error: err.message });
        }
        next();
    });
};

// Analyze text for plagiarism using Gemini AI
const analyzePlagiarism = async (text) => {
    try {
        const prompt = `Analyze this text for plagiarism. Return JSON only:
{
    "overallScore": number (0-100),
    "plagiarismPercentage": number (0-100),
    "originalityScore": number (0-100),
    "flaggedSections": [{"text": "snippet", "confidence": 0.8, "suggestion": "improve", "severity": "medium"}],
    "recommendations": ["suggestion1", "suggestion2"],
    "summary": "brief analysis"
}

Text: ${text}`;

        const analysis = await generateJson(prompt);
        if (typeof analysis.originalityScore !== 'number' || typeof analysis.plagiarismPercentage !== 'number') {
            throw new Error('AI response is missing the scores');
        }
        return analysis;
    } catch (error) {
        console.error('Error analyzing plagiarism:', error);
        throw new Error('Failed to analyze plagiarism');
    }
};

// Upload and analyze document for plagiarism
exports.analyzeDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ msg: 'No document uploaded', error: 'No document uploaded' });
        }

        const { description } = req.body;
        const uploadedBy = req.user?.id || 'anonymous';

        // Extract text from the uploaded file
        const extractedText = await extractText(req.file.buffer, req.file.originalname);
        
        if (!extractedText || extractedText.trim().length === 0) {
            return res.status(400).json({ msg: 'Could not extract text from document', error: 'Could not extract text from document' });
        }

        // Analyze for plagiarism
        const analysis = await analyzePlagiarism(extractedText);

        // Save analysis results
        const analysisResult = {
            title: req.file.originalname,
            description: description || '',
            fileName: req.file.originalname,
            fileSize: req.file.size,
            uploadedBy: uploadedBy,
            analysisDate: new Date(),
            textLength: extractedText.length,
            analysis: analysis
        };

        // In a real application, you would save this to a database
        // For now, we'll return the analysis directly
        res.json({
            msg: 'Plagiarism analysis completed',
            result: analysisResult,
            success: true
        });

    } catch (err) {
        console.error('Plagiarism analysis error:', err.message);
        res.status(err.status || 500).json({ 
            msg: err.message || 'Server error during analysis',
            error: err.message || 'Server error during analysis',
            success: false
        });
    }
};

// Analyze text directly (without file upload)
exports.analyzeText = async (req, res) => {
    try {
        const { text } = req.body;
        const uploadedBy = req.user?.id || 'anonymous';

        if (!text || text.trim().length === 0) {
            return res.status(400).json({ msg: 'No text provided for analysis', error: 'No text provided' });
        }

        if (text.length > 10000) {
            return res.status(400).json({ msg: 'Text too long. Maximum 10,000 characters allowed.', error: 'Text too long' });
        }

        // Analyze for plagiarism
        const analysis = await analyzePlagiarism(text);

        const analysisResult = {
            title: 'Text Analysis',
            text: text,
            uploadedBy: uploadedBy,
            analysisDate: new Date(),
            textLength: text.length,
            analysis: analysis
        };

        res.json({
            msg: 'Plagiarism analysis completed',
            result: analysisResult,
            success: true
        });

    } catch (err) {
        console.error('Plagiarism analysis error:', err.message);
        res.status(500).json({ 
            msg: err.message || 'Server error during analysis',
            error: err.message || 'Server error during analysis',
            success: false
        });
    }
};

// Get analysis history for user
exports.getAnalysisHistory = async (req, res) => {
    try {
        // In a real application, you would fetch from database
        // For now, return empty array
        res.json([]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
