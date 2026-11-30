function Sidebar({
  chats,
  open,
  activeChatId,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat
}) {

  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>

      <h2>✦ CampusAssist</h2>

      <button
        className="new-chat-button"
        onClick={onNewChat}
      >
        + New Chat
      </button>

      <h3>Chat History</h3>

      <div className="chat-history">

        {chats.map(chat => (

          <div
            key={chat.id}
            className={`history-item ${
              activeChatId === chat.id ? 'active' : ''
            }`}
          >

            <button
              className="history-title"
              onClick={() => onSelectChat(chat.id)}
            >
              {chat.title}
            </button>

            <div className="history-actions">

              <button
                onClick={() => onRenameChat(chat.id)}
                title="Rename conversation"
              >
                ✏️
              </button>

              <button
                onClick={() => onDeleteChat(chat.id)}
                title="Delete conversation"
              >
                🗑️
              </button>

            </div>

          </div>

        ))}

      </div>

    </aside>
  )
}

export default Sidebar