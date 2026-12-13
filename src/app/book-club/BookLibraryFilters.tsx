
"use client";

import { useMemo, useState } from "react";
import type { SheetBookItem } from "@/lib/googleSheets";
import BookCard from "./BookCard";

type Props = {
  books: SheetBookItem[];
};

export default function BookLibraryFilters({ books }: Props) {
  const [categoryFilter, setCategoryFilter] = useState("");

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          books.map((book) => book.category).filter(Boolean)
        )
      ).sort(),
    [books]
  );

  const filteredBooks = books.filter(
    (book) =>
      categoryFilter === "" ||
      book.category === categoryFilter
  );

  return (
    <section className="rounded-xl border border-[#4DB5FF]/20 bg-[#0D1B2A]/95 p-6 md:p-8">
      <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-[#FFD54A]">
        Book Library
      </p>

      <h2 className="mb-6 text-3xl font-bold">
        Recommended Reading
      </h2>

      <p className="mb-8 max-w-3xl text-gray-300">
        Explore our collection of recommended books covering
        hockey, analytics, sport management, leadership,
        and more.
      </p>

      {books.length > 0 ? (
        <>
          <div className="mb-8 flex flex-wrap items-end gap-4">
            <label className="block w-full sm:w-64">
              <span className="mb-2 block text-sm font-semibold text-gray-300">
                Category
              </span>

              <select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(event.target.value)
                }
                className="w-full rounded-lg border border-white/10 bg-[#07111F] px-4 py-3 text-sm text-white outline-none transition focus:border-[#4DB5FF]"
              >
                <option value="">All Categories</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setCategoryFilter("")}
              className="rounded-lg border border-[#4DB5FF]/40 px-4 py-3 text-sm font-semibold text-[#4DB5FF] transition hover:border-[#FFD54A] hover:text-[#FFD54A]"
            >
              Reset
            </button>
          </div>

          <div className="mb-6 text-sm text-gray-400">
            Showing {filteredBooks.length} of {books.length} books.
          </div>

          {filteredBooks.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredBooks.map((book) => (
                <BookCard
                  key={`${book.title}-${book.amazonUrl}`}
                  book={book}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 p-6">
              <p className="text-gray-400">
                No books match the selected category.
              </p>
            </div>
          )}
        </>
      ) : (
        <p className="text-gray-400">
          Book recommendations will appear here once added.
        </p>
      )}
    </section>
  );
}
