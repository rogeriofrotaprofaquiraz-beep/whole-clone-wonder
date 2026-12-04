export type PeriodicCell = { number: number; symbol: string; row: number; column: number };

const ROWS = [
  [[1, "H"], [18, "He"]],
  [[1, "Li"], [2, "Be"], [13, "B"], [14, "C"], [15, "N"], [16, "O"], [17, "F"], [18, "Ne"]],
  [[1, "Na"], [2, "Mg"], [13, "Al"], [14, "Si"], [15, "P"], [16, "S"], [17, "Cl"], [18, "Ar"]],
  [[1, "K"], [2, "Ca"], [3, "Sc"], [4, "Ti"], [5, "V"], [6, "Cr"], [7, "Mn"], [8, "Fe"], [9, "Co"], [10, "Ni"], [11, "Cu"], [12, "Zn"], [13, "Ga"], [14, "Ge"], [15, "As"], [16, "Se"], [17, "Br"], [18, "Kr"]],
  [[1, "Rb"], [2, "Sr"], [3, "Y"], [4, "Zr"], [5, "Nb"], [6, "Mo"], [7, "Tc"], [8, "Ru"], [9, "Rh"], [10, "Pd"], [11, "Ag"], [12, "Cd"], [13, "In"], [14, "Sn"], [15, "Sb"], [16, "Te"], [17, "I"], [18, "Xe"]],
  [[1, "Cs"], [2, "Ba"], [4, "Hf"], [5, "Ta"], [6, "W"], [7, "Re"], [8, "Os"], [9, "Ir"], [10, "Pt"], [11, "Au"], [12, "Hg"], [13, "Tl"], [14, "Pb"], [15, "Bi"], [16, "Po"], [17, "At"], [18, "Rn"]],
  [[1, "Fr"], [2, "Ra"], [4, "Rf"], [5, "Db"], [6, "Sg"], [7, "Bh"], [8, "Hs"], [9, "Mt"], [10, "Ds"], [11, "Rg"], [12, "Cn"], [13, "Nh"], [14, "Fl"], [15, "Mc"], [16, "Lv"], [17, "Ts"], [18, "Og"]],
] as const;

const LANTHANIDES = ["La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu"];
const ACTINIDES = ["Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf", "Es", "Fm", "Md", "No", "Lr"];

export const PERIODIC_CELLS: PeriodicCell[] = (() => {
        let atomicNumber = 0;
  const cells = ROWS.flatMap((entries, row) => entries.map(([column, symbol]) => ({ number: ++atomicNumber, symbol, row: row + 1, column })));
  // Main-table atomic numbers skip the two f-block series at group 3.
  const corrected = cells.map((cell) => ({
    ...cell,
    number: cell.row === 6 && cell.column > 3 ? cell.number + 15
      : cell.row === 7 ? cell.number + (cell.column > 3 ? 30 : 15)
        : cell.number,
  }));
  const la = LANTHANIDES.map((symbol, index) => ({ number: 57 + index, symbol, row: 8, column: index + 4 }));
  const ac = ACTINIDES.map((symbol, index) => ({ number: 89 + index, symbol, row: 9, column: index + 4 }));
  return [...corrected, ...la, ...ac].sort((a, b) => a.number - b.number);
})();

export function visibleElement(cell: PeriodicCell, discovered: string[]) {
  return discovered.includes(cell.symbol) ? cell.symbol : "";
}
