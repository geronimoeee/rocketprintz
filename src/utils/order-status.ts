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
