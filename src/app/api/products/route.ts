import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

const CATEGORIES = ["SHIRT", "AGBADA", "KAFTAN", "SENATOR", "GOWN", "ANKARA_SET", "SUIT", "BOUBOU", "TWO_PIECE", "KIDS", "ACCESSORIES"];

// Create a shop product (MD/GM/accountant roles gated by inventory module)
export async function POST(req: Request) {
  try {
    await requireModule("inventory");
    const body = await req.json();
    const { name, category, price, comparePrice, stock, featured, description, sizes, colors, image, branchId } = body;
    if (!name?.trim() || !category || !price || price <= 0) {
      throw new AuthError("Name, category and a positive price are required", 400);
    }
    const cat = CATEGORIES.includes(category) ? category : "SHIRT";

    const sku = `ASO-${cat.slice(0, 3)}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const product = await db.product.create({
      data: {
        name: name.trim(),
        sku,
        category: cat,
        price: Number(price),
        comparePrice: comparePrice ? Number(comparePrice) : null,
        stock: Number.isFinite(Number(stock)) ? Math.max(0, Number(stock)) : 0,
        featured: Boolean(featured),
        description: description?.trim() || null,
        sizes: sizes?.trim() || "S,M,L,XL,XXL",
        colors: colors?.trim() || "",
        image: image || null,
        branchId: branchId || null,
      },
    });
    return Response.json({ ok: true, product });
  } catch (err) {
    return apiError(err);
  }
}
