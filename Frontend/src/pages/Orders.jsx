import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Plus, Trash2, X } from "lucide-react";
import { api } from "../api/client";
import { formatCurrency, formatDate } from "../utils/formatters";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "refunded"];

const PAYMENT_LABELS = {
  card: "Card",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  cod: "Cash on Delivery",
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Order detail modal
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Delete confirmation modal
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Create order modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [customersList, setCustomersList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [initialStatus, setInitialStatus] = useState("paid");
  const [draftItems, setDraftItems] = useState([{ productId: "", quantity: 1 }]);
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders", {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          page,
          limit: 8,
        },
      });
      setOrders(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load orders.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchOrders]);

  async function openCreateModal() {
    setIsCreateOpen(true);
    setCreateError("");
    setOptionsLoading(true);
    setCustomerId("");
    setPaymentMethod("card");
    setInitialStatus("paid");
    setDraftItems([{ productId: "", quantity: 1 }]);

    try {
      const [custRes, prodRes] = await Promise.all([
        api.get("/customers", { params: { limit: 50 } }),
        api.get("/products", { params: { status: "active", limit: 50 } }),
      ]);
      setCustomersList(custRes.data.data);
      setProductsList(prodRes.data.data);
    } catch (err) {
      setCreateError(
        err.response?.data?.message || "Failed to load customers or products."
      );
    } finally {
      setOptionsLoading(false);
    }
  }

  // Live estimated subtotal (server always recalculates the official total)
  const estimatedTotal = useMemo(() => {
    return draftItems.reduce((sum, row) => {
      const product = productsList.find((p) => p._id === row.productId);
      const qty = Math.max(0, Number(row.quantity) || 0);
      return sum + (product ? product.price * qty : 0);
    }, 0);
  }, [draftItems, productsList]);

  function updateDraftItem(index, field, value) {
    setDraftItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  function addDraftItem() {
    setDraftItems((prev) => [...prev, { productId: "", quantity: 1 }]);
  }

  function removeDraftItem(index) {
    setDraftItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleCreateOrder(event) {
    event.preventDefault();
    setCreateError("");

    const cleanItems = draftItems
      .filter((row) => row.productId)
      .map((row) => ({
        productId: row.productId,
        quantity: Number(row.quantity),
      }));

    if (!customerId) {
      setCreateError("Please select a customer.");
      return;
    }
    if (cleanItems.length === 0) {
      setCreateError("Please select at least one product.");
      return;
    }

    setCreating(true);
    try {
      await api.post("/orders", {
        customerId,
        items: cleanItems,
        paymentMethod,
        status: initialStatus,
      });
      setIsCreateOpen(false);
      fetchOrders();
    } catch (err) {
      setCreateError(err.response?.data?.message || "Failed to create order.");
    } finally {
      setCreating(false);
    }
  }

  async function handleStatusChange(orderId, nextStatus) {
    setActionError("");
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      fetchOrders();
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to update order status."
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deletingOrder) return;
    setDeleting(true);
    setActionError("");
    try {
      await api.delete(`/orders/${deletingOrder._id}`);
      setDeletingOrder(null);
      fetchOrders();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to delete order.");
      setDeletingOrder(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="glass panel">
      {actionError && <div className="error-banner">{actionError}</div>}

      <div className="toolbar">
        <div className="toolbar-group">
          <input
            type="text"
            className="control-input"
            placeholder="Search order number..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <select
            className="control-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> Create Order
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          subtitle="Create an order or adjust your status filter."
          action={
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              Create Order
            </button>
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <strong>{order.orderNumber}</strong>
                    </td>
                    <td>
                      <strong>{order.customer?.name || "Unknown"}</strong>
                      <p className="muted">{order.customer?.email || "—"}</p>
                    </td>
                    <td>{order.items.length}</td>
                    <td className="amount">{formatCurrency(order.totalAmount)}</td>
                    <td>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</td>
                    <td>
                      <select
                        className="control-select status-select"
                        value={order.status}
                        disabled={order.status === "refunded"}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.charAt(0).toUpperCase() + st.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setSelectedOrder(order)}
                          title="View order details"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setDeletingOrder(order)}
                          title="Delete order"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Order Details Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        title={selectedOrder?.orderNumber || "Order Details"}
        onClose={() => setSelectedOrder(null)}
        maxWidth={560}
      >
        {selectedOrder && (
          <div className="detail-stack">
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <div>
                <strong>{selectedOrder.customer?.name || "Unknown Customer"}</strong>
                <p className="muted">{selectedOrder.customer?.email}</p>
              </div>
              <StatusBadge status={selectedOrder.status} />
            </div>

            <div>
              {selectedOrder.items.map((item, idx) => (
                <div className="transaction" key={`${item.product}-${idx}`}>
                  <div>
                    <strong>{item.name}</strong>
                    <p>
                      {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <strong>{formatCurrency(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <div className="toolbar" style={{ marginBottom: 0 }}>
              <span className="muted">
                {PAYMENT_LABELS[selectedOrder.paymentMethod]} · {formatDate(selectedOrder.createdAt)}
              </span>
              <strong className="amount" style={{ fontSize: 18 }}>
                Total: {formatCurrency(selectedOrder.totalAmount)}
              </strong>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Order Modal */}
      <Modal
        isOpen={isCreateOpen}
        title="Create Order"
        onClose={() => !creating && setIsCreateOpen(false)}
        maxWidth={600}
      >
        {createError && <div className="error-banner">{createError}</div>}

        {optionsLoading ? (
          <LoadingState message="Loading customers & products..." />
        ) : (
          <form className="auth-form" onSubmit={handleCreateOrder}>
            <label className="field">
              <span>Customer</span>
              <select
                className="control-select"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                required
              >
                <option value="">Select a customer...</option>
                {customersList.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
            </label>

            <div className="field">
              <span>Order Items</span>
              <div className="detail-stack">
                {draftItems.map((row, index) => (
                  <div className="order-item-row" key={index}>
                    <select
                      className="control-select"
                      value={row.productId}
                      onChange={(e) =>
                        updateDraftItem(index, "productId", e.target.value)
                      }
                      required
                    >
                      <option value="">Select active product...</option>
                      {productsList.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} — {formatCurrency(p.price)} ({p.stock} left)
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      step="1"
                      className="control-input qty-input"
                      value={row.quantity}
                      onChange={(e) =>
                        updateDraftItem(index, "quantity", e.target.value)
                      }
                      required
                    />

                    {draftItems.length > 1 && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeDraftItem(index)}
                        title="Remove item"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ justifySelf: "start" }}
                  onClick={addDraftItem}
                >
                  <Plus size={14} /> Add Another Item
                </button>
              </div>
            </div>

            <div className="form-grid-2">
              <label className="field">
                <span>Payment Method</span>
                <select
                  className="control-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="cod">Cash on Delivery</option>
                </select>
              </label>

              <label className="field">
                <span>Initial Status</span>
                <select
                  className="control-select"
                  value={initialStatus}
                  onChange={(e) => setInitialStatus(e.target.value)}
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                </select>
              </label>
            </div>

            <div className="toolbar" style={{ marginBottom: 0 }}>
              <span className="muted">Estimated Total (final total verified by server)</span>
              <strong className="amount">{formatCurrency(estimatedTotal)}</strong>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                disabled={creating}
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={creating}>
                {creating ? "Creating..." : "Create Order"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingOrder)}
        title="Delete Order"
        onClose={() => !deleting && setDeletingOrder(null)}
        maxWidth={420}
      >
        <p className="muted" style={{ marginBottom: 20 }}>
          Delete <strong>{deletingOrder?.orderNumber}</strong>? If not refunded,
          its item stock will be restored automatically.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={deleting}
            onClick={() => setDeletingOrder(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-secondary btn-danger"
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>
    </section>
  );
}