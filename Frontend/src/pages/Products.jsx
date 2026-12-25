import { useCallback, useEffect, useState } from "react";
import { Package, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { api } from "../api/client";
import { removeImage, uploadImage, validateImageFile } from "../api/storage";
import { formatCurrency } from "../utils/formatters";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const CATEGORIES = [
  "Electronics",
  "Furniture",
  "Accessories",
  "Lifestyle",
  "Wearables",
];

const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "Electronics",
  price: "",
  stock: "",
  status: "active",
  imageUrl: "",
  imagePath: "",
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Add / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal state
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/products", {
        params: {
          search: search.trim() || undefined,
          category: category !== "all" ? category : undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          page,
          limit: 8,
        },
      });
      setProducts(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [search, category, statusFilter, page]);

  // Small debounce so typing in search doesn't spam the API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  // Revoke temporary blob URL when preview changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function openCreateModal() {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormError("");
    setIsFormOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      status: product.status,
      imageUrl: product.imageUrl || "",
      imagePath: product.imagePath || "",
    });
    setSelectedFile(null);
    setPreviewUrl(product.imageUrl || "");
    setFormError("");
    setIsFormOpen(true);
  }

  function closeFormModal() {
    if (saving) return;
    setIsFormOpen(false);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormError("");
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      validateImageFile(file);
      setFormError("");
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (err) {
      setFormError(err.message);
      event.target.value = "";
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError("");
    setSaving(true);

    let newlyUploadedPath = "";

    try {
      let imageUrl = form.imageUrl;
      let imagePath = form.imagePath;

      // 1. Upload image to Supabase Storage first (if user picked a new file)
      if (selectedFile) {
        const uploaded = await uploadImage(selectedFile, "product-images", "products");
        imageUrl = uploaded.publicUrl;
        imagePath = uploaded.filePath;
        newlyUploadedPath = uploaded.filePath;
      }

      // 2. Build clean payload with numbers (Zod expects numbers, not strings)
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        status: form.status,
        imageUrl,
        imagePath,
      };

      // 3. Save product in MongoDB via Express
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
      } else {
        await api.post("/products", payload);
      }

      setIsFormOpen(false);
      setSelectedFile(null);
      setPreviewUrl("");
      fetchProducts();
    } catch (err) {
      // Roll back the uploaded image if MongoDB rejected the save (e.g. duplicate SKU 409)
      if (newlyUploadedPath) {
        await removeImage(newlyUploadedPath, "product-images");
      }

      const apiErrors = err.response?.data?.errors;
      if (apiErrors?.length) {
        setFormError(apiErrors.map((e) => `${e.field}: ${e.message}`).join(" | "));
      } else {
        setFormError(err.response?.data?.message || err.message || "Failed to save product.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingProduct) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deletingProduct._id}`);
      setDeletingProduct(null);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete product.");
      setDeletingProduct(null);
    } finally {
      setDeleting(false);
    }
  }

  function getStockClass(stock) {
    if (stock === 0) return "out-stock";
    if (stock < 10) return "low-stock";
    return "";
  }

  return (
    <section className="glass panel">
      {/* Toolbar */}
      <div className="toolbar">
        <div className="toolbar-group">
          <input
            type="text"
            className="control-input"
            placeholder="Search name or SKU..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <select
            className="control-select"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            className="control-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        <button type="button" className="btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Content states */}
      {loading ? (
        <LoadingState message="Loading products..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products found"
          subtitle="Try clearing your filters or add your first product."
          action={
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              Add Product
            </button>
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <div className="product-cell">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="thumb"
                          />
                        ) : (
                          <div className="thumb">
                            <Package size={18} />
                          </div>
                        )}
                        <div>
                          <strong>{product.name}</strong>
                          <p className="muted">{product.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td>{product.category}</td>
                    <td>{formatCurrency(product.price)}</td>
                    <td className={getStockClass(product.stock)}>
                      {product.stock}
                    </td>
                    <td>
                      <StatusBadge status={product.status} />
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditModal(product)}
                          title="Edit product"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setDeletingProduct(product)}
                          title="Delete product"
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
        title={editingProduct ? "Edit Product" : "Add Product"}
        onClose={closeFormModal}
      >
        {formError && <div className="error-banner">{formError}</div>}

        <form className="auth-form" onSubmit={handleSave}>
          <div className="image-upload-row">
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" className="preview-box" />
            ) : (
              <div className="preview-box">
                <Package size={24} />
              </div>
            )}

            <label className="btn-secondary upload-label">
              <Upload size={15} />
              <span>{previewUrl ? "Change Image" : "Upload Image"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                hidden
              />
            </label>
          </div>

          <label className="field">
            <span>Product Name</span>
            <input
              type="text"
              className="control-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>

          <div className="form-grid-2">
            <label className="field">
              <span>SKU</span>
              <input
                type="text"
                className="control-input"
                placeholder="AUD-102"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                required
              />
            </label>

            <label className="field">
              <span>Category</span>
              <select
                className="control-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-grid-2">
            <label className="field">
              <span>Price ($)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                className="control-input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </label>

            <label className="field">
              <span>Stock Quantity</span>
              <input
                type="number"
                min="0"
                step="1"
                className="control-input"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                required
              />
            </label>
          </div>

          <label className="field">
            <span>Status</span>
            <select
              className="control-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={closeFormModal}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingProduct ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingProduct)}
        title="Delete Product"
        onClose={() => !deleting && setDeletingProduct(null)}
        maxWidth={400}
      >
        <p className="muted" style={{ marginBottom: 20 }}>
          Are you sure you want to delete <strong>{deletingProduct?.name}</strong>?
          Its image will also be removed from storage.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={deleting}
            onClick={() => setDeletingProduct(null)}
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
