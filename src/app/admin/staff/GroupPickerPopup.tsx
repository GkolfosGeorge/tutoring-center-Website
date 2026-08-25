"use client";

import { X } from "lucide-react";
import { CLASS_YEAR_TREE } from "@/lib/subjects";
import { Button } from "@/components/ui/button";

type Group = { id: string; name: string; classYear: string | null };

export default function GroupPickerPopup({
  groups,
  selected,
  onChange,
  onClose,
}: {
  groups: Group[];
  selected: string[];
  onChange: (ids: string[]) => void;
  onClose: () => void;
}) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }

  const ungrouped = groups.filter((g) => !g.classYear);

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Επιλογή τμημάτων</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-4 space-y-4 flex-1">
          {CLASS_YEAR_TREE.map((bucket) => {
            const bucketGroups = groups.filter((g) => g.classYear && bucket.years.includes(g.classYear));
            if (bucketGroups.length === 0) return null;
            return (
              <div key={bucket.label}>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                  {bucket.label}
                </p>
                <div className="space-y-1">
                  {bucketGroups.map((g) => (
                    <label key={g.id} className="flex items-center gap-2 text-sm text-gray-700 py-1">
                      <input type="checkbox" checked={selected.includes(g.id)} onChange={() => toggle(g.id)} />
                      {g.name}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
          {ungrouped.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Χωρίς τάξη</p>
              <div className="space-y-1">
                {ungrouped.map((g) => (
                  <label key={g.id} className="flex items-center gap-2 text-sm text-gray-700 py-1">
                    <input type="checkbox" checked={selected.includes(g.id)} onChange={() => toggle(g.id)} />
                    {g.name}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="p-4 border-t border-gray-100 flex justify-end">
          <Button type="button" size="sm" onClick={onClose}>
            Έτοιμο
          </Button>
        </div>
      </div>
    </div>
  );
}
