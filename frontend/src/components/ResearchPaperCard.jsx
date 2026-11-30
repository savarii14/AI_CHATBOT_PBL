function ResearchPaperCard({ paper }) {
  return (
    <div className="research-paper-card">

      <div className="paper-label">
        RESEARCH PAPER
      </div>

      <h3>{paper.title}</h3>

      <p className="paper-authors">
        {paper.authors}
      </p>

      <div className="paper-details">
        <span>{paper.journal}</span>
        <span>{paper.year}</span>
      </div>

      {paper.abstract && (
        <p className="paper-abstract">
          {paper.abstract}
        </p>
      )}

      {paper.url && (
        <a
          href={paper.url}
          target="_blank"
          rel="noopener noreferrer"
          className="paper-link"
        >
          Read Paper ↗
        </a>
      )}

    </div>
  )
}

export default ResearchPaperCard