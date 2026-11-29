"use client";

import React, { useState } from "react";
import { Plus, Tag, X } from "lucide-react";
import { useAnchor } from "@/services/state/AnchorProvider";

export function TagPicker({
  selectedTags,
  onChange,
}: {
  selectedTags: string[];
  onChange: (next: string[]) => void;
}) {
  const { state, actions } = useAnchor();
  const [newTag, setNewTag] = useState("");

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onChange(selectedTags.filter((t) => t !== tag));
    } else {
      onChange([...selectedTags, tag]);
    }
  };

  const handleCreateTag = () => {
    const clean = newTag.trim().toLowerCase().replace(/^#/, "");
    if (!clean) return;
    actions.addCustomTag(clean);
    if (!selectedTags.includes(clean)) {
      onChange([...selectedTags, clean]);
    }
    setNewTag("");
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {state.customTags.map((tag) => {
          const active = selectedTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[#456DE5] bg-[#EAF0FF] text-[#3659C5]"
                  : "border-[#E2E8F0] bg-white text-[#5F6F84] hover:bg-[#EEF2F7]"
              }`}
            >
              <Tag className="h-2.5 w-2.5" />#{tag}
              {active && <X className="h-2.5 w-2.5 ml-0.5" />}
            </button>
          );
        })}
      </div>

      <div className="flex gap-1.5">
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreateTag();
            }
          }}
          placeholder="Create custom tag (e.g. thesis)..."
          className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F] placeholder:text-[#64748B]"
        />
        <button
          type="button"
          onClick={handleCreateTag}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#EEF2F7] px-2.5 py-1.5 text-xs font-medium text-[#18283F] hover:bg-[#E2E8F0] transition-colors cursor-pointer"
        >
          <Plus className="h-3 w-3" /> Add Tag
        </button>
      </div>
    </div>
  );
}
