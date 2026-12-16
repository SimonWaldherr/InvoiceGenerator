import { needsInvoiceReference } from "../invoice/draft.js";
import { renderCompleteness } from "./completeness.js";
import { $, today } from "../utils.js";
import { prepareLocalInvoice } from "../invoice/model.js";
import { collect, draftChangeEvent, populate, validate } from "./draft-form.js";
import { formatNumber, localeChangeEvent, tr } from "./i18n.js";

export function followUpDraft(draft, date = today()) {
  const { header, payment } = draft;
  const credit = header.documentType === "381";
  return {
    ...draft,
    header: {
      ...header,
      precedingNumber: header.number,
      precedingDate: header.date,
      number: "",
      date,
      dueDate: "",
      notes: "",
    },
    payment: credit
      ? {
          type: "97",
          terms: tr(
            "Verrechnung mit der Ursprungsrechnung",
            "Offset against the original invoice",
          ),
        }
      : { ...payment, remittance: "" },
  };
}

function updateDocumentFields(header) {
  const credit = header.documentType === "381";
  const standard = header.documentType === "380";
  const referenced = needsInvoiceReference(header);
  $("#originalFields").hidden = !referenced;
  $("#precedingNumber").required = $("#precedingDate").required = referenced;
  $("#precedingDate").max = header.date;
  $("#precedingNumber").setCustomValidity(
    header.precedingNumber && header.precedingNumber === header.number
      ? tr(
          "Bitte eine neue Belegnummer vergeben.",
          "Assign a new document number.",
        )
      : "",
  );
  $("#useOriginal").hidden =
    standard || Boolean(header.precedingNumber || header.precedingDate);
  $("#useOriginal").disabled = !header.number || !header.date;
  $("#openReminder").hidden = credit;
  const help = standard
    ? tr(
        "Für Rückgaben auf derselben Rechnung unter Positionen einen Abzug hinzufügen. Für eine Mahnung zuerst die fällige Rechnung laden.",
        "For returns on the same invoice, add a deduction under line items. To send a reminder, first load the overdue invoice.",
      )
    : credit
      ? tr(
          "Für eine vollständige oder teilweise Erstattung durch den Verkäufer. Nur gutzuschreibende Positionen übernehmen. Bei Überweisung das Konto des Empfängers prüfen. Keine Selbstabrechnung (389).",
          "For a full or partial credit from the seller. Include only credited items. For transfers, check the recipient’s account. Self-billing (389) is separate.",
        )
      : tr(
          "Die ursprüngliche Rechnung mit allen korrigierten Positionen neu ausstellen. Eine neue Belegnummer vergeben und die Änderung unter Hinweise erläutern.",
          "Reissue the complete invoice with corrected items. Assign a new number and explain the change in the notes.",
        );
  if ($("#typeHelp").textContent !== help) $("#typeHelp").textContent = help;
  $("#quantityHelp").textContent = credit
    ? tr(
        "Gutzuschreibende Mengen positiv erfassen. Ein Abzug verringert die Gutschrift.",
        "Enter credited quantities as positive numbers. A deduction reduces the credit.",
      )
    : tr(
        "Abzüge mit negativer Menge und positivem Einzelpreis erfassen. Steuersatz der ursprünglichen Position prüfen.",
        "Use negative quantities and positive prices for deductions. Check the original VAT rate.",
      );
}

function updateGuide() {
  const draft = collect();
  const { header, totals } = draft;
  updateDocumentFields(header);
  let review = [
    $("#documentType").selectedOptions[0]?.textContent,
    header.number,
    draft.buyer.name,
    header.precedingNumber &&
      tr("Bezug ", "Reference ") + header.precedingNumber,
    formatNumber(totals.gross) + " " + header.currency,
  ]
    .filter(Boolean)
    .join(" · ");
  if (header.documentType === "381") {
    review += tr(
      " · Gutschrift zugunsten des Käufers",
      " · Credit in favour of the buyer",
    );
    review += " · " + $("#payType").selectedOptions[0]?.textContent;
    if (["30", "58"].includes(draft.payment.type))
      review +=
        " · " +
        tr("Empfängerkonto prüfen", "Check recipient account") +
        " " +
        draft.payment.iban;
  }
  $("#review").textContent = review;
  const problem = $("#reviewProblem");
  problem.textContent = reviewProblem(draft);
  problem.hidden = !problem.textContent;
  renderCompleteness(draft, problem.textContent);
}

export function reviewProblem(draft) {
  const errors = validate(draft);
  if (errors.length) return errors.join(" · ");
  try {
    prepareLocalInvoice(draft, "xml");
    return "";
  } catch (error) {
    return error.message;
  }
}

export function initDocumentGuide() {
  $("#useOriginal").onclick = () => {
    if (
      !confirm(
        tr(
          "Nummer und Datum als Bezug übernehmen? Neue Nummer, Fälligkeit, Hinweise und Zahlungsreferenz werden geleert. Bei Gutschriften wird die Zahlung auf Verrechnung ohne Bankdaten umgestellt.",
          "Use the current number and date as the reference? The number, due date, notes and payment reference will be cleared. Credits switch to clearing without bank details.",
        ),
      )
    )
      return;
    populate(followUpDraft(collect()));
    $("#invNumber").focus();
  };
  document.addEventListener(draftChangeEvent, updateGuide);
  document.addEventListener(localeChangeEvent, updateGuide);
  updateGuide();
}
