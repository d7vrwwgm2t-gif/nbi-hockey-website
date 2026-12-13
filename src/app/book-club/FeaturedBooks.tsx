
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { SheetBookItem } from "@/lib/googleSheets";
import BookCard from "./BookCard";

type Props = {
  books: SheetBookItem[];
};

function selectRandomBooks(books: SheetBookItem[]) {
  const shuffled = [...books];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled.slice(0, 3);
}

function FeaturedBooksContent({ books }: Props) {
  const [featuredBooks] = useState(() =>
    selectRandomBooks(books)
  );

  if (featuredBooks.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0D1B2A] p-6">
        <p className="text-gray-400">
          Book recommendations will appear here once added.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {featuredBooks.map((book) => (
        <BookCard
          key={`${book.title}-${book.amazonUrl}`}
          book={book}
          compact
        />
      ))}
    </div>
  );
}

const FeaturedBooks = dynamic(
  () => Promise.resolve(FeaturedBooksContent),
  {
    ssr: false,
    loading: () => (
      <p className="text-sm text-gray-400">
        Loading book recommendations...
      </p>
    ),
  }
);

export default FeaturedBooks;
