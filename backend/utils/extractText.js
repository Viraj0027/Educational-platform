const path = require('path');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

// Returns the readable text of an uploaded .txt, .pdf or .docx file ('' if there is none).
async function extractText(buffer, originalName) {
    const ext = path.extname(originalName).toLowerCase();

    if (ext === '.txt') {
        return buffer.toString('utf8').trim();
    }
    if (ext === '.pdf') {
        const parser = new PDFParse({ data: buffer });
        try {
            const { text } = await parser.getText({ pageJoiner: '' });
            return text.trim();
        } finally {
            await parser.destroy();
        }
    }
    if (ext === '.docx') {
        const { value } = await mammoth.extractRawText({ buffer });
        return value.trim();
    }

    const err = new Error(`${ext || 'This'} files can't be read. Please upload a PDF, DOCX or TXT file.`);
    err.status = 400;
    throw err;
}

module.exports = extractText;
