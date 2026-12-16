import { $ } from "../utils.js";
import { tr } from "./i18n.js";
import {
  describeField,
  focusField,
  invalidFields,
  showProblems,
} from "./validation-ui.js";

function describe(count) {
  if (!count)
    return tr("Pflichtangaben vollständig", "Required fields complete");
  return tr(
    `${count} ${count === 1 ? "Angabe" : "Angaben"} offen`,
    `${count} ${count === 1 ? "item" : "items"} to complete`,
  );
}

// Use the same review for the guide and the sticky status, including errors
// such as a non-positive total that have no single invalid input.
export function renderCompleteness(draft, problem) {
  const fields = invalidFields();
  const first = fields[0];
  const count = fields.length || (problem ? 1 : 0);
  const target = first ?? $(draft.lines.length ? "#invoiceExport" : "#addRow");
  const next = $("#guideNext");
  next.textContent = first
    ? tr("Weiter zu ", "Continue to ") + describeField(first)
    : !draft.lines.length
      ? tr("Position hinzufügen", "Add line item")
      : tr("Zusammenfassung prüfen", "Review document");
  next.onclick = () => focusField(target);

  const pill = $("#barStatus");
  if (!pill) return;
  const text = describe(count);
  pill.dataset.state = count ? "open" : "ok";
  pill.disabled = count === 0;
  pill.setAttribute(
    "aria-label",
    count ? text + ". " + next.textContent : text,
  );
  pill.onclick = () => {
    if (!showProblems()) focusField(target);
  };
  $("#barStatusDot").textContent = count ? String(count) : "✓";
  $("#barStatusText").textContent = text;
}
