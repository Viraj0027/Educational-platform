const { GoogleGenerativeAI } = require('@google/generative-ai');

// Tried in order. Set GEMINI_MODEL in .env to put a different model first.
const MODELS = [
    process.env.GEMINI_MODEL,
    'gemini-2.5-flash',
    'gemini-flash-lite-latest', // usually still answers when the others are overloaded
    'gemini-flash-latest'
].filter(Boolean);

// getGenerativeModel() never contacts the API, so a missing model only shows up
// when generating. The fallback therefore has to wrap generateContent() itself.
async function generateText(prompt, { timeout = 40000 } = {}) {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not configured');
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    let lastError;
    for (const modelId of MODELS) {
        try {
            const model = genAI.getGenerativeModel({ model: modelId }, { timeout });
            const result = await model.generateContent(prompt);
            return result.response.text();
        } catch (err) {
            console.warn(`Gemini model ${modelId} failed:`, err.message);
            lastError = err;
            // A rejected key or request will fail the same way on every model
            if ([400, 401, 403].includes(err.status)) break;
        }
    }
    throw lastError;
}

// Models often wrap JSON in ```json fences or add text around it
function parseJson(text) {
    const start = text.search(/[{[]/);
    const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
    if (start === -1 || end < start) {
        throw new Error('No JSON found in AI response');
    }
    return JSON.parse(text.slice(start, end + 1));
}

async function generateJson(prompt, options) {
    return parseJson(await generateText(prompt, options));
}

module.exports = { generateText, generateJson, parseJson };
