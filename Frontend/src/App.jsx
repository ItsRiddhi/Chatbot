import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import remarkGfm from 'remark-gfm'
import './App.css'

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [showRoadmap, setShowRoadmap] = useState(false)
  const [showWebScraper, setShowWebScraper] = useState(false)
  const [url, setUrl] = useState('')
  const [isScraping, setIsScraping] = useState(false)
  const messagesEndRef = useRef(null)

  // Check for saved theme preference or use system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('darkMode')
    if (savedTheme !== null) {
      setDarkMode(savedTheme === 'true')
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setDarkMode(prefersDark)
    }
  }, [])

  // Save theme preference
  useEffect(() => {
    localStorage.setItem('darkMode', darkMode)
    document.body.classList.toggle('dark-mode', darkMode)
  }, [darkMode])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMessage = input.trim()
    setInput('')
    setMessages(prev => [...prev, { text: userMessage, sender: 'user' }])
    setIsLoading(true)

    try {
      const response = await axios.post('http://localhost:3000/chat', { 
        message: userMessage 
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (response.data && response.data.response) {
        setMessages(prev => [...prev, { text: response.data.response, sender: 'bot' }])
      } else {
        throw new Error('Invalid response format')
      }
    } catch (error) {
      console.error('Error:', error)
      const errorMessage = error.response?.data?.details || error.message || 'An error occurred. Please try again.'
      setMessages(prev => [...prev, { text: errorMessage, sender: 'bot' }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleScrapeWebsite = async (e) => {
    e.preventDefault()
    if (!url.trim()) return

    const userMessage = `Scrape and analyze this website: ${url}`
    setMessages(prev => [...prev, { text: userMessage, sender: 'user' }])
    setIsScraping(true)
    setShowWebScraper(false)

    try {
      const response = await axios.post('http://localhost:3000/chat', { 
        message: userMessage,
        url: url.trim()
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (response.data && response.data.response) {
        setMessages(prev => [...prev, { text: response.data.response, sender: 'bot' }])
      } else {
        throw new Error('Invalid response format')
      }
    } catch (error) {
      console.error('Error:', error)
      const errorMessage = error.response?.data?.details || error.message || 'An error occurred while scraping the website.'
      setMessages(prev => [...prev, { text: errorMessage, sender: 'bot' }])
    } finally {
      setIsScraping(false)
      setUrl('')
    }
  }

  const toggleTheme = () => {
    setDarkMode(!darkMode)
  }

  const toggleRoadmap = () => {
    setShowRoadmap(!showRoadmap)
    if (showWebScraper) setShowWebScraper(false)
  }

  const toggleWebScraper = () => {
    setShowWebScraper(!showWebScraper)
    if (showRoadmap) setShowRoadmap(false)
  }

  const handleRoadmapSuggestion = (suggestion) => {
    setInput(suggestion)
    setShowRoadmap(false)
  }

  // Custom renderer for code blocks
  const CodeBlock = ({ node, inline, className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || '')
    return !inline && match ? (
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={match[1]}
        PreTag="div"
        {...props}
      >
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className={className} {...props}>
        {children}
      </code>
    )
  }

  // Roadmap suggestions based on user's current state
  const getRoadmapSuggestions = () => {
    if (messages.length === 0) {
      return [
        "What can you help me with?",
        "Can you explain how to use this chatbot?",
        "What programming languages do you know?",
        "Can you help me debug my code?"
      ]
    }
    
    // Check if the last message was about a specific topic
    const lastUserMessage = messages.filter(m => m.sender === 'user').pop()?.text.toLowerCase() || ''
    
    if (lastUserMessage.includes('javascript') || lastUserMessage.includes('js')) {
      return [
        "How do I use async/await in JavaScript?",
        "What are JavaScript promises?",
        "Explain JavaScript closures",
        "How do I handle errors in JavaScript?"
      ]
    } else if (lastUserMessage.includes('python')) {
      return [
        "How do I use list comprehensions in Python?",
        "What are Python decorators?",
        "Explain Python generators",
        "How do I handle exceptions in Python?"
      ]
    } else if (lastUserMessage.includes('react')) {
      return [
        "What are React hooks?",
        "How do I manage state in React?",
        "Explain React context API",
        "How do I optimize React performance?"
      ]
    } else if (lastUserMessage.includes('error') || lastUserMessage.includes('bug')) {
      return [
        "How do I debug my code?",
        "What are common debugging techniques?",
        "How do I use console.log effectively?",
        "What tools can help me debug?"
      ]
    }
    
    // Default suggestions
    return [
      "Can you explain that in more detail?",
      "Can you provide an example?",
      "What are the best practices for this?",
      "How can I improve my code?"
    ]
  }

  return (
    <div className={`chat-container ${darkMode ? 'dark-mode' : ''}`}>
      <div className="chat-header">
        <h1>AI Chatbot</h1>
        <div className="header-controls">
          <div className="status-indicator">
            <span className="status-dot"></span>
            <span className="status-text">Online</span>
          </div>
          <button className="theme-toggle" onClick={toggleTheme}>
            {darkMode ? '☀️' : '🌙'}
          </button>
          <button className="roadmap-toggle" onClick={toggleRoadmap}>
            🗺️
          </button>
          <button className="scraper-toggle" onClick={toggleWebScraper}>
            🔍
          </button>
        </div>
      </div>
      
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="welcome-message">
            <h2>Welcome to AI Chatbot</h2>
            <p>Ask me anything! I can help with coding, explanations, or general questions.</p>
            <div className="welcome-suggestions">
              <h3>Try asking me about:</h3>
              <ul>
                <li>Programming concepts and languages</li>
                <li>Code debugging and optimization</li>
                <li>Best practices and design patterns</li>
                <li>Technical explanations and tutorials</li>
                <li>Web scraping and content analysis</li>
              </ul>
            </div>
          </div>
        )}
        
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.sender}`}>
            {message.sender === 'bot' ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code: CodeBlock
                }}
              >
                {message.text}
              </ReactMarkdown>
            ) : (
              message.text
            )}
          </div>
        ))}
        
        {(isLoading || isScraping) && (
          <div className="message bot loading">
            <span>{isScraping ? 'Scraping website' : 'Thinking'}</span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {showRoadmap && (
        <div className="roadmap-panel">
          <div className="roadmap-header">
            <h3>Suggested Questions</h3>
            <button className="close-roadmap" onClick={toggleRoadmap}>×</button>
          </div>
          <div className="roadmap-suggestions">
            {getRoadmapSuggestions().map((suggestion, index) => (
              <button 
                key={index} 
                className="roadmap-suggestion"
                onClick={() => handleRoadmapSuggestion(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {showWebScraper && (
        <div className="scraper-panel">
          <div className="scraper-header">
            <h3>Web Scraper</h3>
            <button className="close-scraper" onClick={toggleWebScraper}>×</button>
          </div>
          <div className="scraper-content">
            <p>Enter a URL to scrape and analyze:</p>
            <form onSubmit={handleScrapeWebsite} className="scraper-form">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="scraper-input"
                disabled={isScraping}
                required
              />
              <button type="submit" className="scraper-button" disabled={isScraping}>
                {isScraping ? 'Scraping...' : 'Scrape & Analyze'}
              </button>
            </form>
            <div className="scraper-info">
              <p>The AI will analyze the content and provide insights about the website.</p>
            </div>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="chat-input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          className="chat-input"
          disabled={isLoading || isScraping}
        />
        <button type="submit" className="send-button" disabled={isLoading || isScraping}>
          {isLoading ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  )
}

export default App
