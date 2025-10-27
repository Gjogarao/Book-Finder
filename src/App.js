import React, { useState, useEffect } from "react";

/*
 Book Finder App
 Uses Open Library Search API:
 https://openlibrary.org/search.json?title={title}&page={page}
*/

const COVER_URL = (id) => `https://covers.openlibrary.org/b/id/${id}-L.jpg`;
const PLACEHOLDER = "https://via.placeholder.com/300x420?text=No+Cover";

function BookCard({ book, onToggleFavorite, isFav }) {
  const cover = book.cover_i ? COVER_URL(book.cover_i) : PLACEHOLDER;
  const authors = book.author_name ? book.author_name.join(", ") : "Unknown";
  return (
    <div className="card">
      <img className="cover" src={cover} alt={book.title} />
      <div className="meta">
        <div style={{fontWeight:600}}>{book.title}</div>
        <div className="small">By: {authors}</div>
        <div className="small">Year: {book.first_publish_year || "N/A"}</div>
        <a className="link" href={`https://openlibrary.org${book.key}`} target="_blank" rel="noreferrer">
          View on Open Library
        </a>
        <div style={{marginTop:8}}>
          <button className="fav-btn" onClick={() => onToggleFavorite(book)}>
            {isFav ? "Remove Favorite" : "Save Favorite"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState([]);
  const [sortBy, setSortBy] = useState("relevance");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); // Open Library pages start at 1
  const [numFound, setNumFound] = useState(0);
  const [favorites, setFavorites] = useState([]);

  // load favorites from localStorage
  useEffect(() => {
    const raw = localStorage.getItem("bf_favorites");
    if (raw) setFavorites(JSON.parse(raw));
  }, []);

  useEffect(() => {
    localStorage.setItem("bf_favorites", JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (book) => {
    const exists = favorites.some((b) => b.key === book.key);
    if (exists) {
      setFavorites(favorites.filter((b) => b.key !== book.key));
    } else {
      // store minimal info
      setFavorites([...favorites, { key: book.key, title: book.title, cover_i: book.cover_i, author_name: book.author_name, first_publish_year: book.first_publish_year }]);
    }
  };

  const fetchBooks = async (q = query, p = page) => {
    if (!q) return;
    setLoading(true);
    try {
      const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(q)}&page=${p}`;
      const res = await fetch(url);
      const data = await res.json();
      let docs = data.docs || [];
      if (sortBy === "year") {
        docs = docs.sort((a, b) => (a.first_publish_year || 0) - (b.first_publish_year || 0));
      } else if (sortBy === "author") {
        docs = docs.sort((a, b) => ((a.author_name?.[0] || "")).localeCompare(b.author_name?.[0] || ""));
      }
      setBooks(docs);
      setNumFound(data.numFound || 0);
    } catch (err) {
      console.error("fetch error", err);
      setBooks([]);
      setNumFound(0);
    }
    setLoading(false);
  };

  const onSearch = () => {
    setPage(1);
    fetchBooks(query, 1);
  };

  const onNext = () => {
    const next = page + 1;
    setPage(next);
    fetchBooks(query, next);
  };

  const onPrev = () => {
    if (page <= 1) return;
    const prev = page - 1;
    setPage(prev);
    fetchBooks(query, prev);
  };

  return (
    <div className="container">
      <header>
        <h1>📚 Book Finder</h1>
        <div className="small">Search books by title using the Open Library API</div>
      </header>

      <div className="controls">
        <input
          type="text"
          placeholder="Enter book title (e.g., data science)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onSearch(); }}
        />

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="relevance">Sort: Relevance</option>
          <option value="year">Sort: Year (ascending)</option>
          <option value="author">Sort: Author (A→Z)</option>
        </select>

        <button onClick={onSearch}>Search</button>

        <button className="secondary" onClick={() => { setQuery(""); setBooks([]); setNumFound(0); setPage(1); }}>Clear</button>
      </div>

      <div style={{marginBottom:8}}>
        {loading && <span className="small">Loading...</span>}
        {!loading && numFound > 0 && <span className="small">Found {numFound} results — page {page}</span>}
      </div>

      <div className="results">
        {books.map((b) => (
          <BookCard
            key={b.key}
            book={b}
            isFav={favorites.some((f) => f.key === b.key)}
            onToggleFavorite={toggleFavorite}
          />
        ))}
      </div>

      <div className="pager">
        <button onClick={onPrev} disabled={page <= 1 || loading} className="secondary">Prev</button>
        <button onClick={onNext} disabled={books.length === 0 || loading}>Next</button>
        <div style={{marginLeft:12}} className="small">
          {books.length === 0 && !loading ? "No results." : ""}
        </div>
      </div>

      <div className="favorite-list">
        <h3>❤️ Favorites</h3>
        {favorites.length === 0 && <div className="small">No favorites saved yet.</div>}
        <div style={{display:"flex", gap:12, flexWrap:"wrap", marginTop:8}}>
          {favorites.map(f => (
            <div key={f.key} style={{width:160, background:"#fff", padding:8, borderRadius:8}}>
              <img src={f.cover_i ? COVER_URL(f.cover_i) : PLACEHOLDER} style={{width:"100%", height:200, objectFit:"cover", borderRadius:6}} alt={f.title} />
              <div style={{fontSize:13, fontWeight:600, marginTop:6}}>{f.title}</div>
              <div className="small">{(f.author_name||[]).slice(0,2).join(", ")}</div>
              <div className="small">Year: {f.first_publish_year || "N/A"}</div>
              <a className="link" href={`https://openlibrary.org${f.key}`} target="_blank" rel="noreferrer">Open</a>
            </div>
          ))}
        </div>
      </div>

      <footer style={{marginTop:24, textAlign:"center"}} className="small">
        Built with Open Library API — <a href="https://openlibrary.org" target="_blank" rel="noreferrer">openlibrary.org</a>
      </footer>
    </div>
  );
}
