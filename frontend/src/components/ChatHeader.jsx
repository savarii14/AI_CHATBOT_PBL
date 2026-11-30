function ChatHeader({ messages = [], theme, onToggleTheme, onMenu }) {

  // Export conversation as TXT
  function handleExportTXT() {

    if (messages.length === 0) {
      alert('There are no messages to export.')
      return
    }

    let content = 'COLLEGE ASSISTANT\n'
    content += 'Conversation Export\n'
    content += '================================\n\n'

    messages.forEach(msg => {

      content += `${msg.sender === 'user' ? 'USER' : 'AI ASSISTANT'}\n`

      if (msg.timestamp) {
        content += `Time: ${msg.timestamp}\n`
      }

      content += `${msg.text}\n\n`

      if (msg.papers?.length > 0) {

        content += 'RESEARCH PAPERS\n'

        msg.papers.forEach((paper, index) => {

          content += `\n[${index + 1}] ${paper.title}\n`
          content += `Authors: ${paper.authors}\n`
          content += `Journal: ${paper.journal}\n`
          content += `Year: ${paper.year}\n`

          if (paper.abstract) {
            content += `Abstract: ${paper.abstract}\n`
          }

          if (paper.url) {
            content += `Link: ${paper.url}\n`
          }

        })

        content += '\n'
      }

      content += '--------------------------------\n\n'

    })

    const blob = new Blob([content], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `chat-export-${Date.now()}.txt`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)

  }


  // Export conversation as PDF
  // Export conversation as professionally formatted PDF
async function handleExportPDF() {

  if (messages.length === 0) {
    alert('There are no messages to export.')
    return
  }

  const { jsPDF } = await import('jspdf')   // loaded only when needed

  const doc = new jsPDF()

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  const margin = 20
  const maxWidth = pageWidth - margin * 2

  let y = 25

  // Theme colours
  const primary = [55, 75, 145]
  const secondary = [100, 110, 130]
  const light = [235, 239, 249]

  // Check page space
  function checkPageSpace(required = 12) {

    if (y + required > pageHeight - 20) {
      doc.addPage()
      y = 25
    }

  }

  // Add formatted text
  function addText(text, size = 10, bold = false, color = [40, 45, 55]) {

    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)

    const lines = doc.splitTextToSize(
      String(text || ''),
      maxWidth
    )

    const lineHeight = size * 0.5 + 2

    lines.forEach(line => {

      checkPageSpace(lineHeight)

      doc.text(line, margin, y)

      y += lineHeight

    })

    y += 3

  }

  // Add section heading
  function addSection(title) {

    checkPageSpace(18)

    doc.setFillColor(...light)

    doc.roundedRect(
      margin,
      y - 5,
      maxWidth,
      11,
      2,
      2,
      'F'
    )

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(...primary)

    doc.text(title, margin + 4, y + 2)

    y += 17

  }


  // DOCUMENT HEADER

  doc.setFillColor(...primary)

  doc.rect(0, 0, pageWidth, 45, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  doc.setTextColor(255, 255, 255)

  doc.text('COLLEGE ASSISTANT', margin, 20)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)

  doc.text('Conversation Report', margin, 29)

  doc.setFontSize(9)

  doc.text(
    `Generated: ${new Date().toLocaleDateString()}`,
    margin,
    37
  )

  y = 58

  addText(
    'CONVERSATION OVERVIEW',
    13,
    true,
    primary
  )

  addText(
    `Total messages: ${messages.length}`,
    10,
    false,
    secondary
  )

  y += 5


  // CONVERSATION CONTENT

  messages.forEach((msg, index) => {

    addSection(
      msg.sender === 'user'
        ? 'USER QUESTION'
        : 'AI ASSISTANT RESPONSE'
    )

    if (msg.timestamp) {

      addText(
        `Time: ${msg.timestamp}`,
        8,
        false,
        secondary
      )

    }

    addText(msg.text, 10)

    // RESEARCH PAPER DETAILS

    if (msg.papers?.length > 0) {

      addText(
        'REFERENCED RESEARCH PAPERS',
        11,
        true,
        primary
      )

      msg.papers.forEach((paper, paperIndex) => {

        checkPageSpace(30)

        addText(
          `[${paperIndex + 1}] ${paper.title}`,
          10,
          true,
          primary
        )

        addText(`Authors: ${paper.authors}`)
        addText(`Journal: ${paper.journal}`)
        addText(`Publication year: ${paper.year}`)

        if (paper.abstract) {

          addText(
            'Abstract:',
            9,
            true
          )

          addText(
            paper.abstract,
            9,
            false,
            secondary
          )

        }

        if (paper.url) {

          addText(
            `Paper link: ${paper.url}`,
            9,
            false,
            primary
          )

          // Make the URL clickable
          const linkLines = doc.splitTextToSize(
            paper.url,
            maxWidth
          )

          const linkHeight = 9 * 0.5 + 2

          const lastLine = linkLines[linkLines.length - 1]

          const lastLineWidth = doc.getTextWidth(lastLine)

          doc.link(
            margin,
            y - 3 - linkHeight,
            lastLineWidth,
            linkHeight,
            { url: paper.url }
          )

        }

        y += 5

      })

    }

    y += 8

  })


  // PAGE FOOTERS

  const totalPages = doc.internal.getNumberOfPages()

  for (let page = 1; page <= totalPages; page++) {

    doc.setPage(page)

    doc.setDrawColor(220, 225, 235)

    doc.line(
      margin,
      pageHeight - 15,
      pageWidth - margin,
      pageHeight - 15
    )

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...secondary)

    doc.text(
      'CampusAssist | Chat Export',
      margin,
      pageHeight - 9
    )

    doc.text(
      `Page ${page} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 9,
      { align: 'right' }
    )

  }


  // DOWNLOAD PDF

  doc.save(
    `chat-export-${Date.now()}.pdf`
  )

}


  const demo = import.meta.env.VITE_USE_MOCK === 'true'


  return (

    <header className="chat-header">

      <button
        className="menu-button"
        onClick={onMenu}
        aria-label="Open chat history"
      >
        ☰
      </button>

      <div className="header-title">
        <h1>CampusAssist</h1>
        <p>
          Your college helpdesk assistant
          {demo && <span className="demo-badge">Demo mode</span>}
        </p>
      </div>

      <div className="export-actions">

        <button
          className="export-button"
          onClick={onToggleTheme}
          aria-label="Switch light or dark theme"
          title="Switch theme"
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        <button
          className="export-button"
          onClick={handleExportTXT}
        >
          ↓ TXT
        </button>

        <button
          className="export-button"
          onClick={handleExportPDF}
        >
          ↓ PDF
        </button>

      </div>

    </header>

  )

}

export default ChatHeader