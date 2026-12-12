import { useEffect, useId, useState } from "react";
import { Plus, Search } from "lucide-react";
import { matches } from "../components/SearchInput";

export default function PatientPicker({ pets, occupied, patient, onSelect, onCreate, disabled }) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const term = query.trim();
  const results = pets.filter((pet) => matches(pet, term, ["name", "owner", "id"]));
  const choices = results.filter((pet) => !occupied.has(pet.id)).slice(0, 8);
  const showCreate = Boolean(term && !results.length);
  const optionCount = choices.length + Number(showCreate);
  const show = open && !patient && !disabled;
  const expanded = show && optionCount > 0;
  const activeOption = expanded && index >= 0 && index < optionCount ? `${listId}-${index}` : undefined;

  useEffect(() => {
    if (activeOption) document.getElementById(activeOption)?.scrollIntoView({ block: "nearest" });
  }, [activeOption]);

  function create() {
    setOpen(false);
    setIndex(-1);
    setQuery("");
    onCreate(term);
  }

  function select(optionIndex) {
    if (choices[optionIndex]) {
      onSelect(choices[optionIndex].id);
      setQuery("");
      setOpen(false);
      setIndex(-1);
    } else if (showCreate) create();
  }

  function handleKey(event) {
    if (event.key === "Escape" && show) {
      event.preventDefault();
      setOpen(false);
      setIndex(-1);
    } else if (["ArrowDown", "ArrowUp"].includes(event.key) && !patient && optionCount) {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setIndex((current) => current < 0
        ? (step > 0 ? 0 : optionCount - 1)
        : (current + step + optionCount) % optionCount,
      );
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (expanded && (index >= 0 || term && optionCount === 1)) select(Math.max(0, index));
    }
  }

  const renderOption = (optionIndex, content, key, className = "") => (
    <li id={`${listId}-${optionIndex}`} className={className} key={key} role="option"
      aria-selected={index === optionIndex} onMouseDown={(event) => event.preventDefault()}
      onClick={() => select(optionIndex)}>
      {content}
    </li>
  );

  return (
    <div className="field boarding-patient-picker">
      <div className="boarding-label-row">
        <label htmlFor="boarding-patient">Pasien (Hewan / Pemilik)</label>
        <button type="button" className="text-button" disabled={disabled} onClick={create}>
          <Plus size={14} /> Tambah pasien
        </button>
      </div>
      <div className="boarding-patient-search">
        <Search size={16} aria-hidden="true" />
        <input id="boarding-patient" role="combobox" aria-autocomplete="list"
          aria-controls={expanded ? listId : undefined} aria-expanded={expanded}
          aria-activedescendant={activeOption}
          aria-required="true" autoComplete="off" placeholder="Ketik nama hewan atau pemilik…"
          disabled={disabled} value={patient ? `${patient.name} · ${patient.owner}` : query}
          onFocus={(event) => {
            setOpen(true);
            if (patient) event.target.select();
          }}
          onBlur={() => { setOpen(false); setIndex(-1); }}
          onChange={(event) => {
            onSelect("");
            setQuery(event.target.value);
            setIndex(-1);
            setOpen(true);
          }}
          onKeyDown={handleKey} />
        {expanded && (
          <ul id={listId} className="boarding-patient-options" role="listbox" aria-label="Pilihan pasien">
            {choices.map((pet, optionIndex) => renderOption(optionIndex,
              <><strong>{pet.name}</strong><small>{pet.owner} · {pet.id}</small></>, pet.id,
            ))}
            {showCreate && renderOption(choices.length,
              <><Plus size={16} /><strong>Tambah pasien baru</strong></>, "create", "boarding-patient-create",
            )}
          </ul>
        )}
      </div>
      {show && term && results.length > 0 && !choices.length && (
        <small role="status">Pasien yang cocok masih dalam penitipan.</small>
      )}
    </div>
  );
}
