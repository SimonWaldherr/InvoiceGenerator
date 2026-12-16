import test from "node:test";
import assert from "node:assert/strict";
import { draft } from "../tools/invoice-fixtures.mjs";
import { invoiceAmounts } from "../src/invoice/amounts.js";
import { prepareLocalInvoice } from "../src/invoice/model.js";
import { createLocalInvoiceArtifact } from "../src/invoice/export.js";
import { followUpDraft, reviewProblem } from "../src/ui/document-guide.js";
import { createExampleDraft } from "../src/ui/example-draft.js";
import { copyDraftForNewInvoice } from "../src/ui/import-data.js";
import { parseLineCsv, serializeLineCsv } from "../src/ui/line-csv.js";
import { reminderSource, reminderText } from "../src/ui/reminder.js";

const original = createExampleDraft("XRECHNUNG", "UBL");
function followUp(documentType) {
  return {
    ...original,
    header: {
      ...original.header,
      documentType,
      precedingNumber: "R&01",
      precedingDate: "2025-01-01",
    },
    payment: { type: "97" },
  };
}

test("signed quantities round symmetrically and survive CSV import", () => {
  const item = {
    ...draft.lines[0],
    price: 1.005,
    qty: -1,
    disc: 0,
    cat: "S",
    rate: 19,
  };
  const lines = [item, { ...item, price: 2, qty: 1 }];
  const amounts = invoiceAmounts(lines);
  assert.equal(amounts.lines[0].lineNet, -1.01);
  assert.deepEqual(amounts.totals, {
    net: 0.99,
    tax: 0.19,
    gross: 1.18,
    due: 1.18,
  });
  assert.equal(parseLineCsv(serializeLineCsv(amounts.lines, "de"))[0].qty, -1);
  assert.equal(invoiceAmounts([{ ...item, price: 0.5 }]).totals.tax, -0.1);
  for (const change of [{ qty: 0 }, { qty: -1000001 }, { price: -1 }])
    assert.throws(() =>
      prepareLocalInvoice(
        { ...draft, lines: [...draft.lines, { ...item, ...change }] },
        "xml",
      ),
    );
  assert.throws(
    () => prepareLocalInvoice({ ...draft, lines: [item] }, "xml"),
    /positiven/,
  );
});

test("credit notes use UBL CreditNote and CII 381 with a structured reference", async () => {
  const note = followUp("381");
  const xml = await (await createLocalInvoiceArtifact(note, "xml")).text();
  assert.match(xml, /<CreditNote xmlns="[^"]+:CreditNote-2"/);
  assert.match(xml, /<cbc:CreditNoteTypeCode>381</);
  assert.match(xml, /<cac:CreditNoteLine>/);
  assert.match(xml, /<cbc:CreditedQuantity /);
  assert.match(xml, /<cbc:PaymentDueDate>/);
  assert.doesNotMatch(
    xml,
    /<cbc:DueDate>|<cac:InvoiceLine>|<cac:PayeeFinancialAccount>/,
  );
  assert.match(xml, /<cac:BillingReference>[\s\S]*R&amp;01/);
  note.header.syntax = "CII";
  const cii = await (await createLocalInvoiceArtifact(note, "xml")).text();
  assert.match(cii, /<ram:TypeCode>381</);
  assert.match(
    cii,
    /<ram:InvoiceReferencedDocument>[\s\S]*R&amp;01[\s\S]*20250101/,
  );
});

test("corrections retain Invoice syntax and both follow-up types require valid references", async () => {
  const correction = followUp("384");
  const xml = await (
    await createLocalInvoiceArtifact(correction, "xml")
  ).text();
  assert.match(xml, /<cbc:InvoiceTypeCode>384</);
  assert.match(xml, /<cac:InvoiceDocumentReference>/);
  for (const code of ["381", "384"]) {
    const sample = followUp(code);
    for (const changes of [
      { precedingNumber: "" },
      { precedingNumber: sample.header.number },
      { precedingDate: "2025-02-29" },
      { precedingDate: "9999-12-31" },
      { documentType: "389" },
    ])
      assert.throws(() =>
        prepareLocalInvoice(
          { ...sample, header: { ...sample.header, ...changes } },
          "xml",
        ),
      );
    assert.equal(copyDraftForNewInvoice(sample).header.precedingNumber, "");
  }
});

test("converting a loaded invoice does not reuse seller bank details or modify the source", () => {
  const source = structuredClone(draft);
  source.header.documentType = "381";
  const next = followUpDraft(source, "2026-11-02");
  assert.equal(next.header.precedingNumber, draft.header.number);
  assert.equal(next.header.precedingDate, draft.header.date);
  assert.equal(next.header.number, "");
  assert.equal(next.header.dueDate, "");
  assert.equal(next.payment.type, "97");
  assert.equal(next.payment.iban, undefined);
  assert.deepEqual(source.payment, draft.payment);
});

test("a reminder uses an overdue invoice, a separate balance and a new deadline", () => {
  assert.throws(() => reminderSource(draft, draft.header.dueDate));
  assert.throws(() => reminderSource(followUp("381"), "9999-01-01"));
  const invoice = reminderSource(draft, "2026-11-01");
  const letter = reminderText(invoice, "2026-11-01", "2026-11-15", 2.85);
  assert.match(letter, /Mahnung zur Rechnung TEST-1/);
  assert.match(letter, /5,40 EUR.*2,85 EUR/);
  assert.match(letter, /15.11.2026/);
  assert.equal(invoice.totals.due, 5.4);
});

test("optional invoice references must be complete in the editor and export", () => {
  const invoice = followUp("380");
  assert.equal(reviewProblem(invoice), "");
  for (const field of ["precedingDate", "precedingNumber"]) {
    const incomplete = {
      ...invoice,
      header: { ...invoice.header, [field]: "" },
    };
    assert.match(reviewProblem(incomplete), /Ursprungs/);
    assert.throws(() => prepareLocalInvoice(incomplete, "xml"), /Ursprungs/);
  }
});

test("review reports export blockers even when all individual inputs are filled", () => {
  assert.equal(reviewProblem(draft), "");
  assert.match(
    reviewProblem({ ...draft, lines: [{ ...draft.lines[0], qty: -1 }] }),
    /positiven/,
  );
  assert.match(
    reviewProblem({ ...draft, header: { ...draft.header, dueDate: "" } }),
    /Fälligkeitsdatum/,
  );
  assert.match(
    reviewProblem({ ...draft, payment: { type: "58", iban: "DE00" } }),
    /IBAN/,
  );
});
