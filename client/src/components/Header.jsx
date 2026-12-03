import { Link } from 'react-router-dom';
function Header({ info }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div>
          <Link to="/" className="app-header-title">MargdarshakAI</Link>
          <span className="app-header-subtitle">AI Voice Mock Interview</span>
        </div>
        {info && <p className="app-header-info">{info}</p>}
      </div>
    </header>
  );
}
export default Header;
