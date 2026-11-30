import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

function MessageBubble({ msg, index, onCopy, copiedIndex, onRetry }) {

  // Convert numbered citations into clickable links
  const formattedText = msg.papers
    ? msg.text.replace(
        /\[(\d+)\](?!\()/g,
        '[$1](#paper-' + index + '-$1)'
      )
    : msg.text

  return (
    <div className={`message ${msg.sender}${msg.error ? ' error' : ''}`}>

      <div className="message-content">

        {msg.sender === 'bot' ? (

          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}

            components={{
              a: ({ href, children, ...props }) => {

                // Internal research paper citation
                if (href?.startsWith('#paper-')) {
                  return (
                    <a href={href} {...props}>
                      {children}
                    </a>
                  )
                }

                // External links
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    {...props}
                  >
                    {children}
                  </a>
                )
              }
            }}
          >
            {formattedText}
          </ReactMarkdown>

        ) : (

          msg.text

        )}

      </div>

      <div className="message-footer">

        {msg.timestamp && (
          <span className="message-time">
            {msg.timestamp}
          </span>
        )}

        {msg.error && (
          <button
            className="retry-button"
            onClick={() => onRetry(index)}
          >
            ↻ Retry
          </button>
        )}

        {msg.sender === 'bot' && !msg.error && (

          <button
            className="copy-button"
            onClick={() => onCopy(msg.text, index)}
            title="Copy response"
          >
            {copiedIndex === index ? '✓ Copied' : '📋 Copy'}
          </button>

        )}

      </div>

    </div>
  )
}

export default MessageBubble