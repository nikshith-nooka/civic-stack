import type { Route } from "./+types/home";

export function meta(): Route.MetaDescriptors {
  return [{ title: "RTI Saathi" }];
}

export default function Home() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-3xl font-bold">RTI Saathi</h1>
      <p className="mt-4">Not an official government site.</p>
    </main>
  );
}
