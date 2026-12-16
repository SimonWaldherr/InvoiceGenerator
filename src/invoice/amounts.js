// The renderer rounds each discounted line to cents, then applies VAT to
// the sum of those lines for each category and rate.
const money = (cents) => Number(cents) / 100;

function scaledDecimal(value, places) {
  const [whole, fraction = ""] = String(value).split(".");
  if (!/^\d+$/.test(whole) || !/^\d*$/.test(fraction) || fraction.length > places) {
    return null;
  }
  return BigInt(whole + fraction.padEnd(places, "0"));
}

// BigInt division truncates toward zero. Round half cents away from zero
// so an item and its reversal always cancel each other.
function roundToInteger(value, scale) {
  const half = scale / 2n;
  return (value < 0n ? value - half : value + half) / scale;
}

function unitPrice(units) {
  const scale = 100000000n;
  const fraction = String(units % scale).padStart(8, "0").replace(/0+$/, "");
  return String(units / scale) + (fraction ? "." + fraction : "");
}

export function invoiceAmounts(inputLines) {
  const groups = new Map();
  let net = 0n;
  let tax = 0n;
  let complete = true;
  const lines = inputLines.map((line) => {
    const qty = Number.isFinite(line.qty) ? scaledDecimal(Math.abs(line.qty), 4) : null;
    const price = scaledDecimal(line.price, 4);
    const discount = scaledDecimal(line.disc, 2);
    const rate = scaledDecimal(line.rate, 2);
    if (!qty || price === null || discount === null || discount > 10000n || rate === null) {
      complete = false;
      return { ...line, lineNet: null, lineTax: null, lineGross: null };
    }

    const netUnit = price * (10000n - discount);
    const lineNet = roundToInteger((line.qty < 0 ? -qty : qty) * netUnit, 10000000000n);
    const key = `${line.cat}|${rate}`;
    const group = groups.get(key) || { cat: line.cat, rate: line.rate, base: 0n, tax: 0n };
    group.base += lineNet;
    const groupTax = line.cat === "S" ? roundToInteger(group.base * rate, 10000n) : 0n;
    const lineTax = groupTax - group.tax;
    group.tax = groupTax;
    groups.set(key, group);
    net += lineNet;
    tax += lineTax;
    return {
      ...line,
      netUnitPrice: unitPrice(netUnit),
      discountAmount: unitPrice(price * discount),
      lineNet: money(lineNet),
      lineTax: money(lineTax),
      lineGross: money(lineNet + lineTax),
    };
  });

  const gross = complete ? money(net + tax) : null;
  return {
    lines,
    taxBreakdown: [...groups.values()].map((group) => ({ ...group, base: money(group.base), tax: money(group.tax) })),
    totals: { net: complete ? money(net) : null, tax: complete ? money(tax) : null, gross, due: gross },
  };
}
