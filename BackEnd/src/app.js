const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(cors());
app.use(express.json());

// Chat endpoint
app.post('/chat', async (req, res) => {
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        console.log('Received message:', message);
        
        // Get the generative model with the correct model name
        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-pro",
            generationConfig: {
                temperature: 0.7,
                topP: 0.95,
                topK: 40,
                maxOutputTokens: 2048,
            },
        });
        
        // Create a chat session for better context
        const chat = model.startChat({
            history: [],
            generationConfig: {
                temperature: 0.7,
                topP: 0.95,
                topK: 40,
                maxOutputTokens: 2048,
            },
        });
        
        // Generate content with proper formatting
        const result = await chat.sendMessage(message);
        const response = await result.response;
        const text = response.text();
        
        // Format the response with markdown support
        const formattedResponse = formatResponse(text);
        
        console.log('Generated response:', formattedResponse);
        
        res.json({ response: formattedResponse });
    } catch (error) {
        console.error('Detailed error:', error);
        res.status(500).json({ 
            error: 'Failed to generate response',
            details: error.message || 'Unknown error occurred'
        });
    }
});

// Helper function to format the response
function formatResponse(text) {
    // Ensure code blocks are properly formatted
    let formatted = text.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
        return `\`\`\`${lang || ''}\n${code.trim()}\n\`\`\``;
    });
    
    // Ensure inline code is properly formatted
    formatted = formatted.replace(/`([^`]+)`/g, '`$1`');
    
    // Ensure lists are properly formatted
    formatted = formatted.replace(/^\s*[-*]\s/gm, '- ');
    
    // Ensure headings are properly formatted
    formatted = formatted.replace(/^(#{1,6})\s/gm, '$1 ');
    
    return formatted;
}

app.get('/', (req, res) => {
    res.send('Chatbot API is running');
});

module.exports = app;