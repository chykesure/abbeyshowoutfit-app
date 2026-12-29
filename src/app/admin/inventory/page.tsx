import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { shortBranch, formatNaira, cx } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { Package2 } from "lucide-react";
import { EditFabricButton, NewFabricButton } from "./FabricModals";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventory" };

export default async function AdminInventory() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "inventory")) return <EmptyState title="Access restricted" />;

  const [fabrics, products] = await Promise.all([
    db.fabric.findMany({ include: { supplier: true, branch: true }, orderBy: { name: "asc" } }),
    db.product.findMany({ orderBy: { name: "asc" }, include: { branch: true } }),
  ]);

  const fabricValue = fabrics.reduce((s, f) => s + f.unitPrice * f.quantity, 0);
  const productValue = products.reduce((s, p) => s + p.price * p.stock, 0);
  const lowStock = fabrics.filter((f) => f.quantity <= f.reorderLevel);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Warehouse & Materials</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Inventory <span className="gold-text">Control</span></h1>
        </div>
        <div className="flex gap-3 text-sm">
          <span className="card px-4 py-2">Fabric stock value: <span className="font-bold text-gold-400">{formatNaira(fabricValue)}</span></span>
          <span className="card px-4 py-2">Product stock value: <span className="font-bold text-gold-400">{formatNaira(productValue)}</span></span>
          <NewFabricButton />
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="mt-5 rounded-xl border border-royal-500/40 bg-royal-500/10 p-4 text-sm text-white/70">
          <span className="font-semibold text-royal-400">Low stock alert:</span> {lowStock.map((f) => f.name).join(" · ")}, raise purchase orders with suppliers.
        </div>
      )}

      {/* fabrics */}
      <h2 className="mt-8 font-serif text-xl font-bold text-ivory">Fabric Warehouse ({fabrics.length} lines)</h2>
      <div className="card mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead><tr><th>Fabric</th><th>Type</th><th>Colour</th><th>Stock</th><th>Unit Price</th><th>Value</th><th>Supplier</th><th>Branch</th><th></th></tr></thead>
            <tbody>
              {fabrics.map((f) => (
                <tr key={f.id}>
                  <td className="font-medium text-ivory/90">{f.name}<br /><span className="font-mono text-[10px] text-white/35">{f.code}</span></td>
                  <td className="text-white/55">{f.type.replace("_", "-")}</td>
                  <td className="text-white/55">{f.color}</td>
                  <td>
                    <span className={cx("badge", f.quantity <= f.reorderLevel ? "bg-royal-500/15 text-royal-400" : "bg-gold-500/15 text-gold-300")}>
                      {f.quantity} {f.unit}
                    </span>
                    <span className="ml-2 text-[10px] text-white/35">min {f.reorderLevel}</span>
                  </td>
                  <td>{formatNaira(f.unitPrice)}</td>
                  <td className="font-semibold">{formatNaira(f.unitPrice * f.quantity)}</td>
                  <td className="text-white/50">{f.supplier?.name ?? "None"}</td>
                  <td className="text-white/50">{shortBranch(f.branch?.name)}</td>
                  <td>
                    <div className="flex justify-end">
                      <EditFabricButton fabric={{ id: f.id, name: f.name, code: f.code, type: f.type, color: f.color, unit: f.unit, quantity: f.quantity, reorderLevel: f.reorderLevel, unitPrice: f.unitPrice, supplierId: f.supplierId }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* products */}
      <h2 className="mt-10 font-serif text-xl font-bold text-ivory">Ready-Made Stock ({products.length} SKUs)</h2>
      <div className="card mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Stock Value</th><th>Branch</th><th>Status</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium text-ivory/90">{p.name}<br /><span className="font-mono text-[10px] text-white/35">{p.sku}</span></td>
                  <td className="text-white/55">{p.category.replace("_", " ")}</td>
                  <td>{formatNaira(p.price)}</td>
                  <td><span className={cx("badge", p.stock === 0 ? "bg-royal-500/15 text-royal-400" : p.stock <= 5 ? "bg-gold-500/15 text-gold-300" : "bg-green-500/15 text-green-300")}>{p.stock} pcs</span></td>
                  <td className="font-semibold">{formatNaira(p.price * p.stock)}</td>
                  <td className="text-white/50">{shortBranch(p.branch?.name)}</td>
                  <td><span className={`badge ${p.active ? "bg-green-500/15 text-green-300" : "bg-white/10 text-white/45"}`}>{p.active ? "Active" : "Hidden"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
