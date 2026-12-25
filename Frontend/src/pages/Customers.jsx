import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../api/client";
import { formatCurrency, formatDate } from "../utils/formatters";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Add / Edit modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // View Details modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailError, setDetailError] = useState("");

  // Delete modal
  const [deletingCustomer, setDeletingCustomer] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/customers", {
        params: {
          search: search.trim() || undefined,
          page,
          limit: 8,
        },
      });
      setCustomers(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load customers.");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchCustomers]);

  function openCreateModal() {
    setEditingCustomer(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setIsFormOpen(true);
  }

  function openEditModal(customer) {
    setEditingCustomer(customer);
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone || "",
      address: customer.address || "",
    });
    setFormError("");
    setIsFormOpen(true);
  }

  async function openDetailModal(customerId) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setSelectedCustomer(null);

    try {
      const { data } = await api.get(`/customers/${customerId}`);
      setSelectedCustomer(data.data);
    } catch (err) {
      setDetailError(
        err.response?.data?.message || "Failed to load customer details."
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError("");
    setSaving(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    try {
      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer._id}`, payload);
      } else {
        await api.post("/customers", payload);
      }
      setIsFormOpen(false);
      fetchCustomers();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (apiErrors?.length) {
        setFormError(apiErrors.map((e) => `${e.field}: ${e.message}`).join(" | "));
      } else {
        setFormError(err.response?.data?.message || "Failed to save customer.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingCustomer) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/customers/${deletingCustomer._id}`);
      setDeletingCustomer(null);
      fetchCustomers();
    } catch (err) {
      // Keep the modal open so the user sees the 409 message clearly
      setDeleteError(
        err.response?.data?.message || "Failed to delete customer."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="glass panel">
      <div className="toolbar">
        <div className="toolbar-group">
          <input
            type="text"
            className="control-input"
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <button type="button" className="btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> Add Customer
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading customers..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCustomers} />
      ) : customers.length === 0 ? (
        <EmptyState
          title="No customers found"
          subtitle="Add your first customer or adjust your search."
          action={
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              Add Customer
            </button>
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer._id}>
                    <td>
                      <div className="product-cell">
                        <div className="avatar">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{customer.name}</strong>
                          <p className="muted">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>{customer.phone || "—"}</td>
                    <td>{customer.address || "—"}</td>
                    <td>{formatDate(customer.createdAt)}</td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openDetailModal(customer._id)}
                          title="View order history"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditModal(customer)}
                          title="Edit customer"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => {
                            setDeleteError("");
                            setDeletingCustomer(customer);
                          }}
                          title="Delete customer"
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isFormOpen}
        title={editingCustomer ? "Edit Customer" : "Add Customer"}
        onClose={() => !saving && setIsFormOpen(false)}
      >
        {formError && <div className="error-banner">{formError}</div>}

        <form className="auth-form" onSubmit={handleSave}>
          <label className="field">
            <span>Full Name</span>
            <input
              type="text"
              className="control-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              className="control-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>

          <div className="form-grid-2">
            <label className="field">
              <span>Phone</span>
              <input
                type="text"
                className="control-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Address</span>
              <input
                type="text"
                className="control-input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </label>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              disabled={saving}
              onClick={() => setIsFormOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingCustomer ? "Save Changes" : "Create Customer"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Detail & Order History Modal */}
      <Modal
        isOpen={detailOpen}
        title="Customer Details"
        onClose={() => setDetailOpen(false)}
        maxWidth={600}
      >
        {detailLoading ? (
          <LoadingState message="Loading order history..." />
        ) : detailError ? (
          <ErrorState message={detailError} />
        ) : selectedCustomer ? (
          <div className="detail-stack">
            <div>
              <h4>{selectedCustomer.name}</h4>
              <p className="muted">
                {selectedCustomer.email}
                {selectedCustomer.phone ? ` · ${selectedCustomer.phone}` : ""}
              </p>
              {selectedCustomer.address && (
                <p className="muted">{selectedCustomer.address}</p>
              )}
            </div>

            <div className="detail-stats">
              <div className="mini-stat">
                <span className="muted">Total Orders</span>
                <strong>{selectedCustomer.totalOrders}</strong>
              </div>
              <div className="mini-stat">
                <span className="muted">Total Spent</span>
                <strong className="amount">
                  {formatCurrency(selectedCustomer.totalSpent)}
                </strong>
              </div>
            </div>

            <div>
              <h4 style={{ marginBottom: 10 }}>Order History</h4>
              {selectedCustomer.orders.length === 0 ? (
                <EmptyState
                  title="No orders yet"
                  subtitle="This customer hasn't placed an order yet."
                />
              ) : (
                selectedCustomer.orders.map((order) => (
                  <div className="transaction" key={order._id}>
                    <div>
                      <strong>{order.orderNumber}</strong>
                      <p>
                        {formatDate(order.createdAt)} · <StatusBadge status={order.status} />
                      </p>
                    </div>
                    <strong className="amount">
                      {formatCurrency(order.totalAmount)}
                    </strong>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingCustomer)}
        title="Delete Customer"
        onClose={() => !deleting && setDeletingCustomer(null)}
        maxWidth={420}
      >
        {deleteError && <div className="error-banner">{deleteError}</div>}

        <p className="muted" style={{ marginBottom: 20 }}>
          Are you sure you want to delete <strong>{deletingCustomer?.name}</strong>?
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={deleting}
            onClick={() => setDeletingCustomer(null)}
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
