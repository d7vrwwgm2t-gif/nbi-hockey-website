
import { getBooksFromSheet } from "@/lib/googleSheets";
import BookLibraryFilters from "./BookLibraryFilters";

export const metadata = {
  title: "Book Club | NBI Hockey",
  description:
    "A curated collection of recommended books from NBI Hockey.",
};

export default async function BookClubPage() {
  const books = await getBooksFromSheet();

  return (
    <main className="min-h-screen text-white">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <section className="mb-16">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-[#FFD54A]">
            Book Club
          </p>

          <h1 className="mb-6 max-w-4xl text-5xl font-bold leading-tight md:text-7xl">
            Expanding our understanding of the game.
          </h1>

          <p className="max-w-3xl text-xl text-gray-300">
            A curated collection of recommended reading from
            NBI Hockey. Explore books on hockey, analytics,
            sport management, leadership, and the ideas
            shaping the future of sport.
          </p>

          <p className="mt-5 text-sm text-gray-400">
            As an Amazon Associate I earn from qualifying purchases.
          </p>
        </section>

        <BookLibraryFilters books={books} />
      </div>
    </main>
  );
}
