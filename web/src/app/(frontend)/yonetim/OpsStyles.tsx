// Operasyon sayfalarının ortak stili; yazdırırken site header/footer gizlenir
const css = `
.ops-wrap { max-width: 1000px; margin: 0 auto; padding: 24px 16px 48px; color: #111; }
.ops-wrap h1 { font-size: 28px; font-weight: 800; margin: 0 0 4px; }
.ops-wrap h2 { font-size: 20px; font-weight: 800; margin: 24px 0 8px; }
.ops-muted { color: #555; font-size: 14px; }
.ops-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 12px 0 16px; }
.ops-bar form { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.ops-bar input[type=date] { font-size: 16px; padding: 6px 8px; border: 1px solid #bbb; border-radius: 6px; }
.ops-btn { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 15px; font-weight: 700; padding: 8px 14px;
  border-radius: 8px; border: 1px solid #1f7f39; background: #1f7f39; color: #fff; cursor: pointer; text-decoration: none; }
.ops-btn.ops-ghost { background: #fff; color: #1f7f39; }
.ops-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin: 8px 0 16px; }
.ops-stat { border: 1px solid #ccc; border-radius: 8px; padding: 8px 12px; }
.ops-stat b { display: block; font-size: 22px; }
.ops-stat span { font-size: 13px; color: #555; }
.ops-table { width: 100%; border-collapse: collapse; font-size: 17px; }
.ops-table th, .ops-table td { border: 1px solid #999; padding: 8px 10px; text-align: left; vertical-align: top; }
.ops-table th { background: #edfaf0; font-size: 14px; text-transform: uppercase; letter-spacing: .3px; }
.ops-table td.num, .ops-table th.num { text-align: right; white-space: nowrap; }
.ops-table td.chk, .ops-table th.chk { width: 56px; text-align: center; }
.ops-box { display: inline-block; width: 20px; height: 20px; border: 2px solid #111; border-radius: 3px; }
.ops-cat { background: #e8f5e9; font-weight: 800; font-size: 18px; }
.ops-list { list-style: none; padding: 0; margin: 0; }
.ops-list li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #ddd; flex-wrap: wrap; }
.ops-list a { color: #2f6f34; font-weight: 700; }
@media (max-width: 600px) { .ops-table { font-size: 15px; } .ops-wrap h1 { font-size: 22px; } }
@media print {
  header, footer, .ops-noprint, .mantine-Notifications-root { display: none !important; }
  main { min-height: 0 !important; }
  body, .ops-wrap { background: #fff !important; color: #000 !important; }
  .ops-wrap { max-width: none; padding: 0; }
  .ops-wrap * { color: #000 !important; background: transparent !important; box-shadow: none !important; }
  .ops-table th, .ops-table td { border-color: #000; }
  .ops-table tr { break-inside: avoid; }
  .ops-stat { border-color: #000; }
  a { text-decoration: none; }
}
`

export function OpsStyles({ page }: { page?: string }) {
  return <style>{css + (page ?? '')}</style>
}
