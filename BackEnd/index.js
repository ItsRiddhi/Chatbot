const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');
const cheerio = require('cheerio');
require('dotenv').config();

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Google Generative AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Create a chat session
let chat;

// Function to scrape website content
async function scrapeWebsite(url) {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);
    
    // Remove script and style elements
    $('script').remove();
    $('style').remove();
    
    // Extract text content
    const title = $('title').text().trim();
    const headings = [];
    $('h1, h2, h3').each((i, elem) => {
      headings.push($(elem).text().trim());
    });
    
    // Extract main content (focusing on article or main content areas)
    let mainContent = '';
    $('article, main, .content, .main, #content, #main').each((i, elem) => {
      mainContent += $(elem).text().trim() + '\n\n';
    });
    
    // If no main content found, get body text
    if (!mainContent) {
      mainContent = $('body').text().trim();
    }
    
    // Clean up the text (remove excessive whitespace)
    mainContent = mainContent.replace(/\s+/g, ' ').trim();
    
    // Extract links
    const links = [];
    $('a').each((i, elem) => {
      const href = $(elem).attr('href');
      if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
        links.push({
          text: $(elem).text().trim(),
          url: href
        });
      }
    });
    
    return {
      title,
      headings,
      content: mainContent.substring(0, 5000), // Limit content length
      links: links.slice(0, 10) // Limit number of links
    };
  } catch (error) {
    console.error('Error scraping website:', error);
    throw new Error(`Failed to scrape website: ${error.message}`);
  }
}

// Chat endpoint
app.post('/chat', async (req, res) => {
  try {
    const { message, url } = req.body;
    
    // Check if this is a web scraping request
    if (url) {
      try {
        const scrapedData = await scrapeWebsite(url);
        
        // Format the scraped data for the AI
        const formattedData = `
Website: ${scrapedData.title}
Main Headings: ${scrapedData.headings.join(', ')}
Content Summary: ${scrapedData.content.substring(0, 1000)}...
        `;
        
        // Initialize chat if not already done
        if (!chat) {
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
          chat = model.startChat({
            history: [
              {
                role: "user",
                parts: "You are a helpful AI assistant that can analyze web content. Please provide insights and summaries of the content I share with you."
              },
              {
                role: "model",
                parts: "I'll help you analyze web content and provide useful insights. Please share the content you'd like me to analyze."
              }
            ],
            generationConfig: {
              maxOutputTokens: 2048,
            },
          });
        }
        
        // Send the scraped data to the AI
        const result = await chat.sendMessage(`I've scraped this website: ${url}\n\nHere's the content:\n${formattedData}\n\nPlease provide insights and a summary of this content.`);
        const response = await result.response;
        const text = response.text();
        
        return res.json({ response: text });
      } catch (error) {
        return res.status(400).json({ 
          error: "Failed to scrape website", 
          details: error.message 
        });
      }
    }
    
    // Regular chat request
    if (!chat) {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
      chat = model.startChat({
        history: [],
        generationConfig: {
          maxOutputTokens: 2048,
        },
      });
    }
    
    const result = await chat.sendMessage(message);
    const response = await result.response;
    const text = response.text();
    
    res.json({ response: text });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      error: "An error occurred", 
      details: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
}); 