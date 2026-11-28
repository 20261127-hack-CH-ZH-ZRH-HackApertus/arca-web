import Link from "next/link";

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="ARCA">
      <svg
        aria-hidden="true"
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M2 26 13.2 6h5.3L7.4 26H2Zm14.5-11.9L23.1 26H29L19.5 9.2l-3 4.9Z"
          fill="currentColor"
        />
      </svg>
      <span>ARCA</span>
    </Link>
  );
}
