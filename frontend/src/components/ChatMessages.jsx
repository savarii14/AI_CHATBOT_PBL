import MessageBubble from './MessageBubble'
import ResearchPaperCard from './ResearchPaperCard'

function ChatMessages({
  messages,
  isLoading,
  bottomRef,
  onCopy,
  copiedIndex,
  onRetry
}) {

  return (
    <main className="chat-container">

      <div className="messages">

        {messages.map((msg, index) => (

          <div key={index}>

            <MessageBubble
              msg={msg}
              index={index}
              onCopy={onCopy}
              copiedIndex={copiedIndex}
              onRetry={onRetry}
            />

            {/* Display research papers if available */}
            {msg.papers && msg.papers.length > 0 && (

              <div className="research-papers">

                {msg.papers.map((paper, paperIndex) => (

                  <ResearchPaperCard
                    key={paperIndex}
                    paper={paper}
                  />

                ))}

              </div>

            )}

          </div>

        ))}

        {isLoading && (

          <div className="message bot typing">

            <span className="typing-label">
              CampusAssist is typing
            </span>

            <span className="typing-dot"></span>
            <span className="typing-dot"></span>
            <span className="typing-dot"></span>

          </div>

        )}

        <div ref={bottomRef}></div>

      </div>

    </main>
  )
}

export default ChatMessages