import { data } from "react-router";

// Any unknown address: a real 404, shown by the root ErrorBoundary.
export function loader() {
  throw data(null, { status: 404 });
}

export default function NotFound() {
  return null;
}
