import { useState, useEffect, useRef } from 'react'
import Sidebar from './components/Sidebar'
import ChatHeader from './components/ChatHeader'
import ChatMessages from './components/ChatMessages'
import ChatInput from './components/ChatInput'
import { sendChat } from './services/api'

import 'katex/dist/katex.min.css'
import './App.css'
import './theme.css'


function App() {

  // Load saved conversations
  const [chats, setChats] = useState(() => {

    try {
      const savedChats = localStorage.getItem('college-chat-history')

      return savedChats
        ? JSON.parse(savedChats)
        : [{ id: 1, title: 'New Chat', messages: [] }]

    } catch {
      return [{ id: 1, title: 'New Chat', messages: [] }]
    }

  })


  // Select the first saved conversation
  const [activeChatId, setActiveChatId] = useState(() => {

    try {
      const savedChats = JSON.parse(
        localStorage.getItem('college-chat-history')
      )

      return savedChats?.[0]?.id || 1

    } catch {
      return 1
    }

  })


  const [message, setMessage] = useState('')
  const [loadingChatId, setLoadingChatId] = useState(null)
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [notice, setNotice] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('college-theme') ||
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    } catch {
      return 'light'
    }
  })

  const bottomRef = useRef(null)
  const abortRef = useRef(null)
  const noticeTimerRef = useRef(null)


  // Find active conversation
  const activeChat = chats.find(
    chat => chat.id === activeChatId
  )

  const messages = activeChat?.messages || []
  const isLoading = loadingChatId === activeChatId


  // Save conversations
  useEffect(() => {

    try {
      localStorage.setItem('college-chat-history', JSON.stringify(chats))
    } catch {
      // storage full or blocked: the chat still works, it just won't be saved
    }

  }, [chats])


  // Apply and remember the theme
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('college-theme', theme)
    } catch {
      // ignore: theme just won't be remembered
    }
  }, [theme])


  // Automatically scroll to latest message
  useEffect(() => {

    bottomRef.current?.scrollIntoView({
      behavior: 'smooth'
    })

  }, [messages, isLoading])


  // Clean up timers
  useEffect(() => {

    return () => {
      abortRef.current?.abort()
      clearTimeout(noticeTimerRef.current)
    }

  }, [])


  // Show notifications
  function showNotice(text) {

    setNotice(text)

    clearTimeout(noticeTimerRef.current)

    noticeTimerRef.current = setTimeout(() => {
      setNotice('')
    }, 3000)

  }


  // Add a bot reply to a chat and stop the loading indicator
  function addBotMessage(chatId, fields) {

    const botMessage = {
      sender: 'bot',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      }),
      ...fields
    }

    setChats(previous =>
      previous.map(chat =>
        chat.id === chatId
          ? { ...chat, messages: [...chat.messages, botMessage] }
          : chat
      )
    )

    setLoadingChatId(null)

  }


  // Send message
  function handleSend(text) {

    // `text` comes from the suggestion cards; otherwise use the input box
    const userText = (typeof text === 'string' ? text : message).trim()

    if (!userText || isLoading) return

    const chatId = activeChatId

    const userMessage = {
      text: userText,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    }

    setChats(previous =>
      previous.map(chat =>
        chat.id === chatId
          ? {
              ...chat,

              title: chat.messages.length === 0
                ? userText.slice(0, 25)
                : chat.title,

              messages: [...chat.messages, userMessage]
            }
          : chat
      )
    )

    setMessage('')
    requestReply(chatId, userText)

  }


  // Ask the backend for a reply (each chat is its own session)
  function requestReply(chatId, userText) {

    setLoadingChatId(chatId)

    const controller = new AbortController()
    abortRef.current = controller

    sendChat(userText, String(chatId), controller.signal)
      .then(data => addBotMessage(chatId, { text: data.reply }))
      .catch(error => {

        if (error.name === 'AbortError') return   // user pressed Stop

        addBotMessage(chatId, {
          error: true,
          text: error.name === 'TimeoutError'
            ? 'The server is taking too long to answer. Please try again.'
            : "I can't reach the server right now. Please check that the backend is running and try again."
        })

      })

  }


  // Retry after an error: remove the error message and ask again
  function handleRetry(index) {

    if (isLoading) return

    const question = messages
      .slice(0, index)
      .reverse()
      .find(m => m.sender === 'user')?.text

    if (!question) return

    setChats(previous =>
      previous.map(chat =>
        chat.id === activeChatId
          ? { ...chat, messages: chat.messages.filter((_, i) => i !== index) }
          : chat
      )
    )

    requestReply(activeChatId, question)

  }


  // Stop response generation
  function handleStopGeneration() {

    abortRef.current?.abort()
    abortRef.current = null

    setLoadingChatId(null)

    showNotice('Response generation stopped.')

  }


  // Create new conversation
  function handleNewChat() {

    const newChat = {
      id: Date.now(),
      title: 'New Chat',
      messages: []
    }

    setChats(previous => [newChat, ...previous])
    setActiveChatId(newChat.id)
    setMessage('')

  }


  // Rename conversation
  function handleRenameChat(chatId) {

    const chat = chats.find(c => c.id === chatId)

    if (!chat) return

    const newTitle = window.prompt(
      'Enter a new conversation name:',
      chat.title
    )

    if (!newTitle?.trim()) return

    setChats(previous =>
      previous.map(chat =>
        chat.id === chatId
          ? { ...chat, title: newTitle.trim() }
          : chat
      )
    )

  }


  // Delete conversation
  function handleDeleteChat(chatId) {

    const confirmed = window.confirm(
      'Are you sure you want to delete this conversation?'
    )

    if (!confirmed) return

    const remainingChats = chats.filter(
      chat => chat.id !== chatId
    )

    if (remainingChats.length === 0) {

      const newChat = {
        id: Date.now(),
        title: 'New Chat',
        messages: []
      }

      setChats([newChat])
      setActiveChatId(newChat.id)

    } else {

      setChats(remainingChats)

      if (activeChatId === chatId) {
        setActiveChatId(remainingChats[0].id)
      }

    }

  }


  // Copy AI response
  async function handleCopy(text, index) {

    try {

      await navigator.clipboard.writeText(text)

      setCopiedIndex(index)

      setTimeout(() => {
        setCopiedIndex(null)
      }, 2000)

    } catch (error) {

      console.error(error)
      showNotice('Unable to copy response.')

    }

  }


  return (

    <div className="app">

      {/* SIDEBAR */}

      <Sidebar
        chats={chats}
        open={sidebarOpen}
        activeChatId={activeChatId}
        onNewChat={() => { handleNewChat(); setSidebarOpen(false) }}
        onSelectChat={id => { setActiveChatId(id); setSidebarOpen(false) }}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
      />


      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}


      {/* MAIN CONTENT */}

      <div className="main-content">

        <ChatHeader
          messages={messages}
          theme={theme}
          onToggleTheme={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
          onMenu={() => setSidebarOpen(true)}
        />


        {/* CHAT AREA */}

        {messages.length === 0 ? (

          <main className="chat-container">

            <div className="welcome-message">

              <div className="hero-badge">
                ✦ YOUR CAMPUS ASSISTANT
              </div>

              <div className="welcome-icon">
                ✦
              </div>

              <h2>
                How can I help you today?
              </h2>

              <p>
                Ask about admissions, fees, exams, timetables, the library and more.
                I'm here whenever you need me.
              </p>

              <div className="suggestion-heading">
                GET STARTED WITH
              </div>

              <div className="suggestion-grid">

                <button
                  onClick={() => handleSend(
                    'What is the admission process?'
                  )}
                >
                  <span className="card-icon">🎓</span>
                  <strong>Admissions</strong>
                  <small>Eligibility, documents and dates</small>
                  <span className="card-arrow">↗</span>
                </button>

                <button
                  onClick={() => handleSend(
                    'What is the fee structure?'
                  )}
                >
                  <span className="card-icon">💳</span>
                  <strong>Fees</strong>
                  <small>Amounts and due dates</small>
                  <span className="card-arrow">↗</span>
                </button>

                <button
                  onClick={() => handleSend(
                    'When are the exams?'
                  )}
                >
                  <span className="card-icon">📝</span>
                  <strong>Exams</strong>
                  <small>Schedules and results</small>
                  <span className="card-arrow">↗</span>
                </button>

                <button
                  onClick={() => handleSend(
                    'What are the library timings?'
                  )}
                >
                  <span className="card-icon">🏫</span>
                  <strong>Campus Info</strong>
                  <small>Library, hostel and events</small>
                  <span className="card-arrow">↗</span>
                </button>

              </div>

            </div>

          </main>

        ) : (

          <ChatMessages
            messages={messages}
            isLoading={isLoading}
            bottomRef={bottomRef}
            onCopy={handleCopy}
            copiedIndex={copiedIndex}
            onRetry={handleRetry}
          />

        )}


        {/* NOTIFICATION */}

        {notice && (
          <div className="notification">
            {notice}
          </div>
        )}


        {/* MESSAGE INPUT */}

        <ChatInput
          message={message}
          setMessage={setMessage}
          onSend={handleSend}
          isLoading={isLoading}
          onStopGeneration={handleStopGeneration}
        />

      </div>

    </div>

  )

}

export default App