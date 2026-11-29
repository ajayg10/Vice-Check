export default function NotFound() {
  return (
    <section className="screen screen--notfound">
      <p className="passed-title passed-title--fail">Mission failed</p>
      <h1 className="logo logo--small">
        <span className="logo-line">Wrong</span> <span className="logo-line">Turn</span>
      </h1>
      <p className="lead">This street doesn&apos;t exist. Even the gators are confused.</p>
      <a className="btn" href="/">
        Take the quiz
      </a>
    </section>
  );
}
