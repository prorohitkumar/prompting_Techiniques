import { CheckSquare, Square, Circle, CheckCircle } from "lucide-react";

export default function StatusCheckbox({
  checked,
  onChange,
  disabled = false,
  className = "",
  id,
  label,
  darkMode = false,
  type = "checkbox",
}) {
  // pick icon set based on type
  const IconChecked =
    type === "radio" ? CheckCircle : CheckSquare;
  const IconUnchecked =
    type === "radio" ? Circle : Square;

  const icon = checked ? (
    <IconChecked
      size={18}
      className={`${
        darkMode ? "text-blue-400" : "text-blue-600"
      } transition-transform duration-150 scale-110`}
    />
  ) : (
    <IconUnchecked
      size={18}
      className={`${
        darkMode ? "text-gray-400" : "text-gray-500"
      } transition-transform duration-150`}
    />
  );

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2 cursor-pointer select-none
        transition-all duration-200
        ${
          disabled
            ? "opacity-50 cursor-not-allowed"
            : "hover:opacity-90"
        }
        ${className}
      `}
    >
      {/* Hidden native input for accessibility */}
      <input
        id={id}
        type={type === "radio" ? "radio" : "checkbox"}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        aria-checked={checked}
        className="hidden"
      />

      {/* Custom icon */}
      <span className="flex-shrink-0">{icon}</span>

      {/* Optional label */}
      {label && (
        <span
          className={`text-sm leading-none ${
            darkMode ? "text-gray-200" : "text-gray-800"
          }`}
        >
          {label}
        </span>
      )}
    </label>
  );
}
