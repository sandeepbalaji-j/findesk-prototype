/*
 * "Sep", not "Sept" (10 Nov 2026). Newer browsers print September's short
 * name as "Sept" for en-IN and en-GB, so dates read "4 Sept 2026" on Sales
 * and the uploaded-invoices table beside "13 Sep 2026" on Purchases (which
 * formats with date-fns). About forty call sites use toLocaleDateString, so
 * the one difference is corrected where they all meet. Imported once, from
 * pages/_app.tsx, on the server and in the browser alike.
 */
const fix = (text: string) => text.replace(/\bSept\b/g, "Sep");

type Formatter = (this: Date, ...args: unknown[]) => string;
const proto = Date.prototype as unknown as Record<string, Formatter> & {
  __shortSep?: boolean;
};
if (!proto.__shortSep) {
  for (const name of ["toLocaleDateString", "toLocaleString"]) {
    const original = proto[name];
    proto[name] = function (this: Date, ...args: unknown[]) {
      return fix(original.apply(this, args));
    };
  }
  Object.defineProperty(proto, "__shortSep", { value: true });
}

export {};
