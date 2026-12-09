import { Search } from "lucide-react";

export function SearchInput({ value, change, placeholder, label = "Cari" }) {
  return (
    <label className="search-box">
      <Search size={17} />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => change(event.target.value)}
      />
    </label>
  );
}

export function matches(row, query, keys) {
  const needle = query.trim().toLocaleLowerCase("id-ID");
  return keys.some((key) =>
    (row[key] || "").toLocaleLowerCase("id-ID").includes(needle),
  );
}
