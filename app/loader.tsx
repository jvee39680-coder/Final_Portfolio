import { Pulsar } from "ldrs/react";

export default function Loader() {
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-white"
      role="status"
      aria-live="polite"
    >
      <Pulsar size="100" speed="1.75" color="black" />
      <span className="sr-only">Loading portfolio...</span>
    </div>
  );
}
