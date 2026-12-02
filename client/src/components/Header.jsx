function Header({ info }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div>
          <span className="app-header-title">MargdarshakAI</span>
          <span className="app-header-subtitle">AI Voice Mock Interview</span>
        </div>
        {info && <p className="app-header-info">{info}</p>}
      </div>
    </header>
  );
}
export default Header;
