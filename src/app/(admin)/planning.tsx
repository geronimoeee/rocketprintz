
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  SafeAreaView,
  useWindowDimensions,
} from "react-native";

import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

import { db } from "../../firebase/config";

import PlanningUI, {
  PlanningStatus,
  PlanningUIItem,
  PlanningUIOperator,
  PlanningUIOrder,
} from "../../components/ui/planning-ui";

// Mengubah Date menjadi teks YYYY-MM-DD
// berdasarkan tanggal lokal perangkat.
const formatLocalDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Mengubah teks YYYY-MM-DD menjadi Date lokal
// (pukul 00.00 waktu perangkat).
const parseLocalDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return new Date();
  }

  return new Date(year, month - 1, day);
};

export default function PlanningPage() {
  const { width } = useWindowDimensions();

  const [planning, setPlanning] =
    useState<PlanningUIItem[]>([]);

  const [orders, setOrders] =
    useState<PlanningUIOrder[]>([]);

  const [operators, setOperators] =
    useState<PlanningUIOperator[]>([]);

  const [modalVisible, setModalVisible] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [orderId, setOrderId] =
    useState("");

  const [machine, setMachine] =
    useState("");

  const [operatorId, setOperatorId] =
    useState("");

  const [scheduledDate, setScheduledDate] =
    useState(new Date());

  const [status, setStatus] =
    useState<PlanningStatus>("planned");

  const [showDatePicker, setShowDatePicker] =
    useState(false);

  // Status planning saat form edit dibuka
  const [originalStatus, setOriginalStatus] =
    useState<PlanningStatus>("planned");

  const [activePicker, setActivePicker] =
    useState<
      "order" |
      "machine" |
      "operator" |
      "status" |
      null
    >(null);

  // ====================================================
  // FIREBASE
  // ====================================================

  useEffect(() => {
    const unsubPlanning = onSnapshot(
      collection(db, "planning"),
      (snapshot) => {
        const data =
          snapshot.docs.map((item) => ({
            id: item.id,
            ...(item.data() as Omit<
              PlanningUIItem,
              "id"
            >),
          }));

        setPlanning(data);
      }
    );

    const unsubOrders = onSnapshot(
      collection(db, "orders"),
      (snapshot) => {
        const data =
          snapshot.docs.map((item) => ({
            id: item.id,
            ...(item.data() as Omit<
              PlanningUIOrder,
              "id"
            >),
          }));

        setOrders(data);
      }
    );

    const unsubUsers = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const data =
          snapshot.docs
            .map((item) => ({
              id: item.id,
              ...(item.data() as Omit<
                PlanningUIOperator,
                "id"
              >),
            }))
            .filter(
              (user) =>
                user.role ===
                "operator"
            );

        setOperators(data);
      }
    );

    return () => {
      unsubPlanning();
      unsubOrders();
      unsubUsers();
    };
  }, []);

  // ====================================================
  // ORDER YANG BELUM MEMILIKI PLANNING
  // ====================================================

  const availableOrders =
    useMemo(() => {
      return orders.filter(
        (order) => {
          if (editingId) {
            const current =
              planning.find(
                (item) =>
                  item.id ===
                  editingId
              );

            if (
              current?.orderId ===
              order.id
            ) {
              return true;
            }
          }

          // Order yang sudah selesai tidak direncanakan ulang
          if ((order as { status?: string }).status === "completed") {
            return false;
          }

          return !planning.some(
            (item) =>
              item.orderId ===
              order.id
          );
        }
      );
    }, [
      orders,
      planning,
      editingId,
    ]);

  // ====================================================
  // DATA PLANNING DENGAN DATA ORDER TERBARU
  // Data order dan nama operator diambil dari koleksi
  // orders dan users agar ikut berubah ketika diedit.
  // ====================================================

  const planningView =
    useMemo(() => {
      // Berjalan, lalu direncanakan, lalu selesai; menurut tanggal
      const rank = (status: string) =>
        status === "running" ? 0 : status === "completed" ? 2 : 1;

      const sorted = [...planning].sort(
        (a, b) =>
          rank(a.status) - rank(b.status) ||
          String(a.scheduledDate).localeCompare(String(b.scheduledDate))
      );

      return sorted.map((item) => {
        const order = orders.find(
          (o) => o.id === item.orderId
        );

        const operator = operators.find(
          (op) => op.id === item.operatorId
        );

        return {
          ...item,
          orderCode:
            order?.orderCode ?? item.orderCode,
          customerName:
            order?.customerName ?? item.customerName,
          product:
            order?.product ?? item.product,
          quantity:
            order?.quantity ?? item.quantity,
          operatorName:
            operator?.name ?? item.operatorName,
        };
      });
    }, [planning, orders, operators]);

  // ====================================================
  // SELECTED
  // ====================================================

  const selectedOrder =
    orders.find(
      (item) =>
        item.id === orderId
    );

  const selectedOperator =
    operators.find(
      (item) =>
        item.id === operatorId
    );

  // ====================================================
  // RESET
  // ====================================================

  const resetForm = () => {
    setEditingId(null);
    setOrderId("");
    setMachine("");
    setOperatorId("");
    setScheduledDate(parseLocalDate(formatLocalDate(new Date())));
    setStatus("planned");
    setOriginalStatus("planned");
    setShowDatePicker(false);
    setActivePicker(null);
  };

  // ====================================================
  // TAMBAH
  // ====================================================

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  // ====================================================
  // TUTUP MODAL
  // ====================================================

  const closeModal = () => {
    resetForm();
    setModalVisible(false);
  };

  // ====================================================
  // SIMPAN
  // ====================================================

  const savePlanning = async () => {
    if (!orderId) {
      Alert.alert(
        "Validasi",
        "Silakan pilih order."
      );
      return;
    }

    if (!machine) {
      Alert.alert(
        "Validasi",
        "Silakan pilih mesin."
      );
      return;
    }

    if (!operatorId) {
      Alert.alert(
        "Validasi",
        "Silakan pilih operator."
      );
      return;
    }

    if (!selectedOrder) {
      Alert.alert(
        "Error",
        "Order tidak ditemukan."
      );
      return;
    }

    const current = planning.find(
      (item) => item.id === editingId
    );

    if (current?.status === "completed") {
      Alert.alert(
        "Planning sudah selesai",
        "Produksi yang sudah selesai tidak dapat diubah."
      );
      return;
    }

    if (current?.status === "running" && current.orderId !== orderId) {
      Alert.alert(
        "Produksi sedang berjalan",
        "Order tidak dapat diganti selama produksi berjalan."
      );
      return;
    }

    // Produksi berjalan tidak boleh dipindah ke mesin yang sedang dipakai
    if (
      current?.status === "running" &&
      status === "running" &&
      planning.some(
        (item) =>
          item.id !== editingId &&
          item.status === "running" &&
          item.machine === machine
      )
    ) {
      Alert.alert(
        "Mesin sedang dipakai",
        `${machine} masih mengerjakan produksi lain.`
      );
      return;
    }

    try {
      // ================================================
      // CEGAH DUPLICATE
      // ================================================

      if (!editingId) {
        const duplicate =
          planning.some(
            (item) =>
              item.orderId ===
              orderId
          );

        if (duplicate) {
          Alert.alert(
            "Planning Sudah Ada",
            "Order ini sudah memiliki planning dan tidak dapat ditambahkan lagi."
          );

          return;
        }
      }

      const data = {
        orderId,

        // Snapshot order
        orderCode:
          selectedOrder.orderCode ??
          "",

        customerName:
          selectedOrder.customerName,

        product:
          selectedOrder.product,

        quantity:
          selectedOrder.quantity,

        machine,

        operatorId,

        operatorName:
          selectedOperator?.name ??
          "",

        // Format tanggal lokal (YYYY-MM-DD) agar
        // tidak bergeser karena zona waktu WIB
        scheduledDate:
          formatLocalDate(
            scheduledDate
          ),

        // Status hanya ditulis untuk planning baru, atau saat Admin
        // mengembalikan produksi berjalan ke Direncanakan. Status
        // lainnya diubah oleh Operator.
        ...(!editingId
          ? { status: "planned" }
          : status !== originalStatus
            ? { status }
            : {}),

        updatedAt:
          serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(
          doc(
            db,
            "planning",
            editingId
          ),
          data
        );
      } else {
        await addDoc(
          collection(
            db,
            "planning"
          ),
          {
            ...data,
            createdAt:
              serverTimestamp(),
          }
        );
      }

      closeModal();

    } catch (error) {
      console.error(
        "Save planning error:",
        error
      );

      Alert.alert(
        "Error",
        "Gagal menyimpan planning."
      );
    }
  };

  // ====================================================
  // EDIT
  // ====================================================

  const editPlanning = (
    item: PlanningUIItem
  ) => {
    if (item.status === "completed") {
      Alert.alert(
        "Planning sudah selesai",
        "Produksi yang sudah selesai tidak dapat diubah."
      );
      return;
    }

    setOriginalStatus(item.status);
    setEditingId(item.id);
    setOrderId(item.orderId);
    setMachine(item.machine);
    setOperatorId(
      item.operatorId
    );

    setScheduledDate(
      item.scheduledDate
        ? parseLocalDate(
            item.scheduledDate
          )
        : new Date()
    );

    setStatus(item.status);

    setActivePicker(null);
    setShowDatePicker(false);
    setModalVisible(true);
  };

  // ====================================================
  // DELETE
  // ====================================================

  const deletePlanning = (
    id: string
  ) => {
    // Planning yang sedang berjalan tidak boleh dihapus
    if (
      planning.find((item) => item.id === id)?.status === "running"
    ) {
      Alert.alert(
        "Produksi sedang berjalan",
        "Tunggu sampai selesai, atau ubah dulu ke Direncanakan lewat Edit."
      );
      return;
    }

    const remove = async () => {
      try {
        const target = planning.find(
          (item) => item.id === id
        );

        const batch = writeBatch(db);

        if (
          target?.status === "completed" &&
          orders.some((order) => order.id === target.orderId)
        ) {
          batch.update(
            doc(db, "orders", target.orderId),
            {
              status: "completed",
              updatedAt: serverTimestamp(),
            }
          );
        }

        batch.delete(
          doc(
            db,
            "planning",
            id
          )
        );

        await batch.commit();
      } catch (error) {
        console.error(
          error
        );

        Alert.alert(
          "Error",
          "Gagal menghapus planning."
        );
      }
    };

    remove();
  };

  // ====================================================
  // UI
  // ====================================================

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor:
          "#f8fafc",
      }}
    >
      <PlanningUI
        width={width}

        planning={planningView}
        availableOrders={
          availableOrders
        }
        operators={operators}

        modalVisible={
          modalVisible
        }

        editingId={editingId}

        orderId={orderId}
        machine={machine}
        operatorId={operatorId}
        scheduledDate={
          scheduledDate
        }
        status={status}
        canRevert={!!editingId && originalStatus === "running"}

        showDatePicker={
          showDatePicker
        }

        activePicker={
          activePicker
        }

        selectedOrder={
          selectedOrder
        }

        selectedOperator={
          selectedOperator
        }

        openAddModal={
          openAddModal
        }

        closeModal={
          closeModal
        }

        editPlanning={
          editPlanning
        }

        deletePlanning={
          deletePlanning
        }

        savePlanning={
          savePlanning
        }

        setOrderId={
          setOrderId
        }

        setMachine={
          setMachine
        }

        setOperatorId={
          setOperatorId
        }

        setScheduledDate={
          setScheduledDate
        }

        setStatus={
          setStatus
        }

        setShowDatePicker={
          setShowDatePicker
        }

        setActivePicker={
          setActivePicker
        }
      />
    </SafeAreaView>
  );
}
