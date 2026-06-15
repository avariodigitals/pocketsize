"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { Search, X, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";

interface SearchResult {
  key: string;
  displayName: string;
  category: string;
  categoryTitle: string;
  description: string;
  href: string;
}

interface SettingsSearchClientProps {
  searchIndex: SearchResult[];
}

export function SettingsSearchClient({ searchIndex }: SettingsSearchClientProps) {
  const [query, setQuery] = useState("");
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return searchIndex.filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.key.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.categoryTitle.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query, searchIndex]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!isOpen || results.length === 0) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === "Enter" && focusedIndex >= 0) {
        e.preventDefault();
        const result = results[focusedIndex];
        if (result) window.location.href = result.href;
      } else if (e.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, results, focusedIndex]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, SearchResult[]> = {};
    for (const r of results) {
      if (!groups[r.categoryTitle]) groups[r.categoryTitle] = [];
      groups[r.categoryTitle].push(r);
    }
    return groups;
  }, [results]);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
        <Input
          ref={inputRef}
          type="text"
          placeholder="Find a setting..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); setFocusedIndex(-1); }}
          onFocus={() => setIsOpen(true)}
          className="pl-11 pr-10 h-12 rounded-xl border-[#E2E8F0] bg-white text-[#0A1A2F] placeholder:text-[#94A3B8] shadow-sm focus-visible:ring-[#00B8A9]"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); setIsOpen(false); inputRef.current?.focus(); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && query.trim() && (
        <div className="absolute z-50 mt-2 w-full rounded-xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden">
          {results.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[#475569]">
              Nothing found for &quot;{query}&quot;
            </div>
          ) : (
            <div className="max-h-[400px] overflow-y-auto py-2">
              {Object.entries(groupedResults).map(([categoryTitle, items]) => (
                <div key={categoryTitle}>
                  <div className="px-4 py-2 text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                    {categoryTitle}
                  </div>
                  {items.map((item) => {
                    const globalIdx = results.indexOf(item);
                    const isFocused = globalIdx === focusedIndex;
                    return (
                      <Link
                        key={item.key}
                        href={item.href as any}
                        onMouseEnter={() => setFocusedIndex(globalIdx)}
                        className={`flex items-center justify-between px-4 py-3 text-sm transition-colors ${isFocused ? "bg-[#F1F5F9]" : ""}`}
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#0A1A2F] truncate">{item.displayName}</p>
                          <p className="text-xs text-[#475569] truncate">{item.description}</p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0 ml-3" />
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
