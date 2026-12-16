import { $, today } from "../utils.js";
import { prepareLocalInvoice } from "../invoice/model.js";
import { collect } from "./draft-form.js";
import { formatNumber, tr } from "./i18n.js";
import { notify } from "./notify.js";

export function reminderSource(draft, date) {
  const invoice = prepareLocalInvoice(draft, "xml");
  if (
    invoice.documentType === "381" ||
    !invoice.dueDate ||
    invoice.dueDate >= date
  )
    throw new Error(
      tr(
        "Bitte eine Rechnung mit bereits überschrittenem Fälligkeitsdatum laden.",
        "Load an invoice whose due date has passed.",
      ),
    );
  return invoice;
}

function address(party) {
  return [
    party.name,
    party.street,
    party.zip + " " + party.city,
    party.country,
  ].join("\n");
}

function displayDate(date) {
  return date.split("-").reverse().join(".");
}

export function reminderText(invoice, date, deadline, outstanding) {
  const { seller, buyer, number, payment, currency } = invoice;
  const amount = formatNumber(outstanding) + " " + currency;
  const original = formatNumber(invoice.totals.gross) + " " + currency;
  const bank = ["30", "58"].includes(payment.typeCode);
  return [
    address(seller),
    address(buyer),
    displayDate(date),
    tr("Mahnung zur Rechnung ", "Payment reminder for invoice ") + number,
    tr("Guten Tag,", "Dear Sir or Madam,"),
    tr(
      `unsere Rechnung vom ${displayDate(invoice.date)} über ${original} war am ${displayDate(invoice.dueDate)} fällig. Davon sind noch ${amount} offen.`,
      `Our invoice dated ${displayDate(invoice.date)} for ${original} was due on ${displayDate(invoice.dueDate)}. The outstanding balance is ${amount}.`,
    ),
    tr(
      `Bitte begleichen Sie den offenen Betrag bis zum ${displayDate(deadline)}.`,
      `Please settle the outstanding balance by ${displayDate(deadline)}.`,
    ),
    bank &&
      [
        payment.account || seller.name,
        "IBAN " + payment.iban,
        payment.bic && "BIC " + payment.bic,
        tr("Verwendungszweck ", "Reference ") + (payment.remittance || number),
      ]
        .filter(Boolean)
        .join("\n"),
    tr(
      "Falls Sie bereits gezahlt haben, betrachten Sie dieses Schreiben bitte als gegenstandslos.",
      "If you have already paid, please disregard this letter.",
    ),
    tr("Mit freundlichen Grüßen", "Kind regards") + "\n" + seller.name,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function initReminder() {
  const dialog = $("#reminder");
  const form = $("#reminderForm");
  const balance = $("#balance");
  const deadline = $("#deadline");
  const letter = $("#letter");
  let invoice, date;
  function preview() {
    const valid = balance.validity.valid && deadline.validity.valid;
    letter.textContent = valid
      ? reminderText(invoice, date, deadline.value, balance.valueAsNumber)
      : "";
    $("#printLetter").disabled = !valid;
  }
  $("#openReminder").onclick = () => {
    try {
      date = today();
      invoice = reminderSource(collect(), date);
      balance.value = balance.max = invoice.totals.gross.toFixed(2);
      deadline.min = today(1);
      deadline.value = today(14);
      preview();
      dialog.showModal();
    } catch (error) {
      notify(error.message, { error: true });
    }
  };
  form.oninput = preview;
  form.onsubmit = (event) => {
    event.preventDefault();
    preview();
    if (letter.textContent) window.print();
  };
  $("#closeReminder").onclick = () => dialog.close();
  dialog.onclose = () => {
    letter.textContent = "";
  };
}
