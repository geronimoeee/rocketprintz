// Status order yang ditampilkan mengikuti status produksi pada planning.
// Operator hanya mengubah koleksi planning, sehingga status order
// dihitung dari planning yang memiliki orderId yang sama.

type OrderLike = { id: string; status?: string };
type PlanningLike = { orderId?: string; status?: string };

export const getOrderStatus = <T extends string = string>(
  order: OrderLike,
  planning: PlanningLike[]
): T => {
  const related = planning.filter((item) => item.orderId === order.id);

  if (related.some((item) => item.status === "running")) {
    return "processing" as T;
  }

  if (related.length > 0 && related.every((item) => item.status === "completed")) {
    return "completed" as T;
  }

  // Planning ada tetapi belum dimulai
  if (related.length > 0) {
    return "pending" as T;
  }

  // Tanpa planning: pakai status yang tersimpan (data lama atau
  // riwayat order yang planning-nya sudah dihapus)
  return (order.status || "pending") as T;
};

// true jika produksi sudah dimulai atau sudah selesai.
export const isProductionStarted = (
  orderId: string,
  planning: PlanningLike[]
) =>
  planning.some(
    (item) =>
      item.orderId === orderId &&
      (item.status === "running" || item.status === "completed")
  );

// true jika deadline (YYYY-MM-DD) sudah lewat dan order belum selesai.
export const isOverdue = (deadline: string | undefined, status: string) => {
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  return !!deadline && status !== "completed" && deadline < today;
};
