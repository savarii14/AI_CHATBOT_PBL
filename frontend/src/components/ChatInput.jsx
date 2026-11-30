import { useEffect, useRef } from 'react'

function ChatInput({
  message,
  setMessage,
  onSend,
  isLoading,
  onStopGeneration
}) {

  const inputRef = useRef(null)

  // Put the cursor back in the box after every reply
  useEffect(() => {
    if (!isLoading) inputRef.current?.focus()
  }, [isLoading])

  // Shrink the box back after sending
  useEffect(() => {
    if (!message && inputRef.current) inputRef.current.style.height = 'auto'
  }, [message])

  return (
    <footer className="chat-input-area">

      <textarea
        ref={inputRef}
        rows={1}
        aria-label="Type your question"
        maxLength={500}
        placeholder="Ask about admissions, fees, exams, library..."
        value={message}
        onChange={e => {
          setMessage(e.target.value)
          e.target.style.height = 'auto'
          e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'
        }}
        onKeyDown={e => {
          // Enter sends, Shift+Enter makes a new line
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            onSend()
          }
        }}
        disabled={isLoading}
      />

      {isLoading ? (

        <button
          className="stop-button"
          onClick={onStopGeneration}
        >
          ■ Stop
        </button>

      ) : (

        <button
          onClick={onSend}
          disabled={!message.trim()}
        >
          Send ↑
        </button>

      )}

    </footer>
  )
}

export default ChatInput