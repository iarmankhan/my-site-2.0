import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 tabIndex={-1} className="long">
        Page not found
      </h1>
      <p className="lede">This page doesn’t exist. Maybe it never did.</p>
      <p className="go">
        <Link className="step" href="/">
          Go home
        </Link>
      </p>
    </>
  );
}
