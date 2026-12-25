import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ padding: "4rem 2rem", textAlign: "center" }}>
      <h1 style={{ fontSize: "2rem", marginBottom: "1rem" }}>404 - Page Not Found</h1>
      <p style={{ color: "#50504c", marginBottom: "1.5rem" }}>
        This page doesn’t exist or has moved.
      </p>
      <Link href="/" style={{ color: "#121212", textDecoration: "underline" }}>
        Return to Home
      </Link>
    </main>
  );
}
