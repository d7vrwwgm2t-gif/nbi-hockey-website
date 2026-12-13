
"use client";

import { useState } from "react";
import type { SheetBookItem } from "@/lib/googleSheets";

type Props = {
  book: SheetBookItem;
  compact?: boolean;
};

function safeUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export default function BookCard({
  book,
  compact = false,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);

  const coverUrl = safeUrl(book.coverUrl);
  const amazonUrl = safeUrl(book.amazonUrl);

  return (
    <article className="group flex h-full flex-col rounded-xl border border-white/10 bg-[#0D1B2A]/95 p-6 transition hover:border-[#4DB5FF]/50 hover:bg-[#10243A]">

      {/* 3D Book Cover */}
      <div
        className="mb-8 flex h-[290px] items-center justify-center"
        style={{ perspective: "1000px" }}
      >
        <div
          className="relative h-[240px] w-[160px] transition-transform duration-500 motion-safe:group-hover:[transform:rotateY(-10deg)_rotateX(0deg)_translateY(-5px)]"
          style={{
            transformStyle: "preserve-3d",
            transform: "rotateY(-24deg) rotateX(5deg)",
          }}
        >

          {/* Front Cover */}
          <div
            className="absolute inset-0 overflow-hidden rounded-r-sm bg-[#10243A] shadow-2xl"
            style={{
              transform: "translateZ(12px)",
              backfaceVisibility: "hidden",
            }}
          >
            {coverUrl && !imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={`${book.title} book cover`}
                className="h-full w-full object-fill"
                loading="lazy"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center border border-[#FFD54A]/30 p-4 text-center">
                <span className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#FFD54A]">
                  NBI Book Club
                </span>

                <span className="text-lg font-bold text-white">
                  {book.title}
                </span>

                <span className="mt-4 text-xs text-gray-300">
                  {book.author}
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/40 to-transparent" />
          </div>

          {/* Book Spine */}
          <div
            className="absolute left-0 top-0 h-full w-[24px] bg-[#081421]"
            style={{
              transformOrigin: "left center",
              transform:
                "translateZ(12px) rotateY(90deg)",
            }}
          />

          {/* Page Edges */}
          <div
            className="absolute right-0 top-[3px] h-[234px] w-[24px]"
            style={{
              transformOrigin: "right center",
              transform:
                "translateZ(12px) rotateY(-90deg)",
              background:
                "repeating-linear-gradient(to right, #e5e1d8 0px, #e5e1d8 2px, #b9b5ac 3px)",
            }}
          />

          {/* Back Cover */}
          <div
            className="absolute inset-0 rounded-sm bg-[#081421]"
            style={{
              transform: "translateZ(-12px)",
            }}
          />

        </div>
      </div>

      {/* Category */}
      {book.category && (
        <div className="mb-4">
          <span className="rounded-full border border-[#FFD54A]/30 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#FFD54A]">
            {book.category}
          </span>
        </div>
      )}

      {/* Book Information */}
      <h3 className="mb-2 text-xl font-bold text-white">
        {book.title}
      </h3>

      <p className="mb-4 text-sm font-medium text-[#4DB5FF]">
        {book.author}
      </p>

      <p
        className={`mb-6 whitespace-pre-line text-sm leading-relaxed text-gray-300 ${
          compact ? "line-clamp-3" : ""
        }`}
      >
        {book.description}
      </p>

      {/* Amazon Affiliate Link */}
      {amazonUrl && (
        <div className="mt-auto">
          <a
            href={amazonUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="block rounded-lg border border-[#FFD54A]/40 px-4 py-3 text-center text-sm font-semibold text-[#FFD54A] transition hover:bg-[#FFD54A] hover:text-[#07111F]"
          >
            View on Amazon ↗
          </a>

          <p className="mt-3 text-center text-xs leading-relaxed text-gray-300">
            Paid link — we may earn a commission.
          </p>
        </div>
      )}
    </article>
  );
}
