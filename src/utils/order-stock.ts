// Penyimpanan order yang terhubung dengan stok bahan.
// Order dan stok diubah dalam satu transaksi Firestore, sehingga
// keduanya berhasil bersama atau gagal bersama.

import {
  collection,
  doc,
  Firestore,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { formatNumber } from "./format-number";

// Kesalahan yang pesannya boleh langsung ditampilkan ke pengguna.
export class StockError extends Error {}

// Membulatkan agar hitungan desimal (meter, kg) tidak menyisakan
// angka seperti 0.30000000000000004.
const round = (value: number) => Math.round(value * 1000) / 1000;

type SaveOrderInput = {
  // null untuk order baru
  orderId: string | null;
  data: Record<string, unknown>;
  // Kosong hanya untuk order lama yang belum memiliki bahan
  materialId: string;
  materialQty: number;
};

export const saveOrderWithStock = async (
  db: Firestore,
  { orderId, data, materialId, materialQty }: SaveOrderInput
) => {
  const orderRef = orderId
    ? doc(db, "orders", orderId)
    : doc(collection(db, "orders"));

  await runTransaction(db, async (tx) => {
    // Semua pembacaan harus dilakukan sebelum penulisan.
    let oldMaterialId = "";
    let oldQty = 0;

    if (orderId) {
      const oldOrder = await tx.get(orderRef);

      if (!oldOrder.exists()) {
        throw new StockError("Order sudah tidak ada.");
      }

      oldMaterialId = oldOrder.data().materialId ?? "";
      oldQty = Number(oldOrder.data().materialQty ?? 0);
    }

    const newRef = materialId ? doc(db, "materials", materialId) : null;
    const newSnap = newRef ? await tx.get(newRef) : null;

    const oldRef =
      oldMaterialId && oldMaterialId !== materialId
        ? doc(db, "materials", oldMaterialId)
        : null;
    const oldSnap = oldRef ? await tx.get(oldRef) : null;

    const materialData: Record<string, unknown> = {};

    if (newRef && newSnap) {
      const sameMaterial = oldMaterialId === materialId;

      // Bahan yang sudah dihapus boleh tetap tercatat pada order lama
      // selama pemakaiannya tidak berubah.
      if (!newSnap.exists()) {
        if (!sameMaterial || oldQty !== materialQty) {
          throw new StockError("Bahan sudah tidak ada. Pilih bahan lain.");
        }
      } else {
        const material = newSnap.data();
        const stock = Number(material.stock ?? 0);
        const needed = round(materialQty - (sameMaterial ? oldQty : 0));

        if (needed > stock) {
          throw new StockError(
            `Stok ${material.name} tidak cukup. Tersisa ${formatNumber(stock)} ${material.unit}, ` +
              `dibutuhkan ${formatNumber(needed)} ${material.unit}.`
          );
        }

        if (needed !== 0) {
          tx.update(newRef, {
            stock: round(stock - needed),
            updatedAt: serverTimestamp(),
          });
        }

        materialData.materialId = materialId;
        materialData.materialName = material.name ?? "";
        materialData.materialUnit = material.unit ?? "";
        materialData.materialQty = materialQty;
      }
    }

    // Bahan diganti: kembalikan stok bahan sebelumnya.
    if (oldRef && oldSnap?.exists() && newRef) {
      tx.update(oldRef, {
        stock: round(Number(oldSnap.data().stock ?? 0) + oldQty),
        updatedAt: serverTimestamp(),
      });
    }

    if (orderId) {
      tx.update(orderRef, { ...data, ...materialData });
    } else {
      tx.set(orderRef, {
        ...data,
        ...materialData,
        createdAt: serverTimestamp(),
      });
    }
  });

  return orderRef.id;
};

// Menghapus order beserta planning terkait. Stok bahan dikembalikan
// hanya jika produksi belum dimulai dan order masih pending.
export const deleteOrderWithStock = async (db: Firestore, orderId: string) => {
  const planningSnapshot = await getDocs(
    query(collection(db, "planning"), where("orderId", "==", orderId))
  );

  await runTransaction(db, async (tx) => {
    const orderRef = doc(db, "orders", orderId);
    const order = await tx.get(orderRef);

    let started = false;

    for (const item of planningSnapshot.docs) {
      const planning = await tx.get(item.ref);
      const status = planning.data()?.status;

      if (status === "running") {
        throw new StockError(
          "Order ini sedang diproduksi dan tidak dapat dihapus."
        );
      }

      if (status === "completed") {
        started = true;
      }
    }

    const materialId: string = order.data()?.materialId ?? "";
    const materialQty = Number(order.data()?.materialQty ?? 0);
    const pending = (order.data()?.status ?? "pending") === "pending";

    const materialRef = materialId ? doc(db, "materials", materialId) : null;
    const material = materialRef ? await tx.get(materialRef) : null;

    if (!started && pending && materialRef && material?.exists()) {
      tx.update(materialRef, {
        stock: round(Number(material.data().stock ?? 0) + materialQty),
        updatedAt: serverTimestamp(),
      });
    }

    planningSnapshot.docs.forEach((item) => tx.delete(item.ref));
    tx.delete(orderRef);
  });
};
