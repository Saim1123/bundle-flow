import { useState, useEffect, useRef, useCallback } from "react";
import { useFetcher } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BundleImage {
  /** Shopify File GID, e.g. "gid://shopify/MediaImage/123" */
  id: string;
  url: string;
  altText: string;
}

interface BundleImageModalProps {
  open: boolean;
  /** Currently selected image (pre-selected when modal opens) */
  selectedImage: BundleImage | null;
  onConfirm: (image: BundleImage) => void;
  onCancel: () => void;
}

type Tab = "shopify" | "upload";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// ─── Component ────────────────────────────────────────────────────────────────

export function BundleImageModal({
  open,
  selectedImage,
  onConfirm,
  onCancel,
}: BundleImageModalProps) {
  const shopify = useAppBridge();

  // Active tab
  const [tab, setTab] = useState<Tab>("shopify");

  // ── Shopify images state ──
  const [images, setImages] = useState<BundleImage[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [imagesError, setImagesError] = useState<string | null>(null);

  // The image currently highlighted in the modal (may differ from savedSelection)
  const [pendingImage, setPendingImage] = useState<BundleImage | null>(
    selectedImage,
  );

  // ── Upload state ──
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetcher for browsing & uploading
  const imagesFetcher = useFetcher<{
    images?: BundleImage[];
    pageInfo?: { hasNextPage: boolean; endCursor: string | null };
    error?: string;
  }>();

  const uploadFetcher = useFetcher<{
    success?: boolean;
    file?: BundleImage;
    error?: string;
  }>();

  // Debounce timer for search
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track whether the current load is a reset (new search/open) vs. append (load more)
  const isLoadResetRef = useRef(true);

  // ── Reset state when modal opens ──────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    setPendingImage(selectedImage);
    setTab("shopify");
    setSearchQuery("");
    setImages([]);
    setCursor(null);
    setHasNextPage(false);
    setImagesError(null);
    setUploadFile(null);
    setPreviewUrl(null);
    setUploadError(null);
    setIsUploading(false);
    isLoadResetRef.current = true;
    fetchImages("", null, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ── Fetch Shopify images ──────────────────────────────────────────────────
  const fetchImages = useCallback(
    (query: string, afterCursor: string | null, reset: boolean) => {
      setIsLoadingImages(true);
      setImagesError(null);
      if (reset) {
        setImages([]);
        isLoadResetRef.current = true;
      } else {
        isLoadResetRef.current = false;
      }

      const params = new URLSearchParams({ intent: "list", query });
      if (afterCursor) params.set("cursor", afterCursor);

      imagesFetcher.load(`/app/images?${params.toString()}`);
    },
    [imagesFetcher],
  );

  // Handle images fetcher response
  useEffect(() => {
    if (imagesFetcher.state !== "idle") return;
    if (!imagesFetcher.data) return;

    setIsLoadingImages(false);

    if (imagesFetcher.data.error) {
      setImagesError(imagesFetcher.data.error);
      return;
    }

    const incoming = imagesFetcher.data.images ?? [];
    const pageInfo = imagesFetcher.data.pageInfo;

    if (isLoadResetRef.current) {
      setImages(incoming);
    } else {
      setImages((prev) => [...prev, ...incoming]);
    }

    setHasNextPage(pageInfo?.hasNextPage ?? false);
    setCursor(pageInfo?.endCursor ?? null);
  }, [imagesFetcher.state, imagesFetcher.data]);

  // ── Handle search with debounce ───────────────────────────────────────────
  function handleSearchChange(value: string) {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setCursor(null);
      fetchImages(value, null, true);
    }, 400);
  }

  function handleLoadMore() {
    if (!hasNextPage || isLoadingImages) return;
    fetchImages(searchQuery, cursor, false);
  }

  // ── Upload flow ───────────────────────────────────────────────────────────
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setUploadError(null);

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError("Only JPG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError("File size must be 10 MB or less.");
      return;
    }

    setUploadFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  }

  function handleUploadConfirm() {
    if (!uploadFile || isUploading) return;
    setIsUploading(true);
    setUploadError(null);

    const fd = new FormData();
    fd.append("intent", "upload");
    fd.append("file", uploadFile);

    uploadFetcher.submit(fd, {
      method: "POST",
      action: "/app/images",
      encType: "multipart/form-data",
    });
  }

  // Handle upload fetcher response
  useEffect(() => {
    if (uploadFetcher.state !== "idle") return;
    if (!uploadFetcher.data) return;

    setIsUploading(false);

    if (uploadFetcher.data.error) {
      setUploadError(uploadFetcher.data.error);
      shopify.toast.show(uploadFetcher.data.error, { isError: true });
      return;
    }

    if (uploadFetcher.data.success && uploadFetcher.data.file) {
      const uploaded = uploadFetcher.data.file;
      shopify.toast.show("Image uploaded successfully!");

      // Add to the images list and select it, then switch to shopify tab
      setImages((prev) => [uploaded, ...prev]);
      setPendingImage(uploaded);
      setTab("shopify");

      // Clean up preview
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setUploadFile(null);
    }
  }, [uploadFetcher.state, uploadFetcher.data]);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // ── Confirm / Cancel ──────────────────────────────────────────────────────
  function handleConfirm() {
    if (!pendingImage) return;
    onConfirm(pendingImage);
  }

  if (!open) return null;

  const isUploadBusy = isUploading || uploadFetcher.state !== "idle";

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onCancel}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 9998,
        }}
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bundle-image-modal-title"
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 9999,
          background: "var(--p-color-bg-surface, #fff)",
          borderRadius: "var(--p-border-radius-300, 12px)",
          boxShadow: "var(--p-shadow-600, 0 8px 32px rgba(0,0,0,0.2))",
          display: "flex",
          flexDirection: "column",
          width: "min(90vw, 760px)",
          maxHeight: "85vh",
          overflow: "hidden",
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            padding: "20px 24px 0",
            borderBottom:
              "1px solid var(--p-color-border-subdued, #e1e3e5)",
            flexShrink: 0,
          }}
        >
          <p
            id="bundle-image-modal-title"
            style={{
              margin: "0 0 16px",
              fontSize: "16px",
              fontWeight: 650,
              color: "var(--p-color-text, #303030)",
            }}
          >
            Select Bundle Image
          </p>

          {/* Tabs */}
          <div style={{ display: "flex", gap: "0" }}>
            {(
              [
                { key: "shopify", label: "Shopify Images" },
                { key: "upload", label: "Upload from Device" },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                style={{
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: tab === key ? 600 : 400,
                  color:
                    tab === key
                      ? "var(--p-color-text-interactive, #006fbb)"
                      : "var(--p-color-text-secondary, #616161)",
                  background: "none",
                  border: "none",
                  borderBottom:
                    tab === key
                      ? "2px solid var(--p-color-text-interactive, #006fbb)"
                      : "2px solid transparent",
                  cursor: "pointer",
                  transition: "color 0.15s, border-color 0.15s",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Body ── */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 24px",
          }}
        >
          {/* ── Tab: Shopify Images ── */}
          {tab === "shopify" && (
            <div>
              {/* Search */}
              <div style={{ marginBottom: "16px" }}>
                <input
                  type="search"
                  placeholder="Search images by filename…"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    fontSize: "14px",
                    borderRadius: "var(--p-border-radius-200, 8px)",
                    border:
                      "1px solid var(--p-color-border, #8c9196)",
                    outline: "none",
                    boxSizing: "border-box",
                    background:
                      "var(--p-color-bg-input, #fff)",
                    color: "var(--p-color-text, #303030)",
                  }}
                  aria-label="Search images"
                />
              </div>

              {/* Error */}
              {imagesError && (
                <div
                  style={{
                    marginBottom: "12px",
                    padding: "10px 14px",
                    background:
                      "var(--p-color-bg-surface-critical-subdued, #fff4f4)",
                    borderRadius:
                      "var(--p-border-radius-200, 8px)",
                    color:
                      "var(--p-color-text-critical, #d82c0d)",
                    fontSize: "13px",
                  }}
                >
                  {imagesError}
                </div>
              )}

              {/* Loading state */}
              {isLoadingImages && images.length === 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(120px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      style={{
                        aspectRatio: "1",
                        borderRadius:
                          "var(--p-border-radius-200, 8px)",
                        background:
                          "var(--p-color-bg-surface-secondary, #f1f2f3)",
                        animation: "pulse 1.5s ease-in-out infinite",
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!isLoadingImages &&
                images.length === 0 &&
                !imagesError && (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "48px 24px",
                      color:
                        "var(--p-color-text-secondary, #616161)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "48px",
                        marginBottom: "12px",
                        opacity: 0.4,
                      }}
                    >
                      🖼️
                    </div>
                    <p
                      style={{
                        margin: "0 0 4px",
                        fontWeight: 600,
                        fontSize: "14px",
                      }}
                    >
                      {searchQuery
                        ? "No images found"
                        : "No images in your store"}
                    </p>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "13px",
                      }}
                    >
                      {searchQuery
                        ? "Try a different search term, or upload a new image."
                        : `Switch to "Upload from Device" to add one.`}
                    </p>
                  </div>
                )}

              {/* Image grid */}
              {images.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(120px, 1fr))",
                    gap: "12px",
                  }}
                >
                  {images.map((img) => {
                    const isSelected = pendingImage?.id === img.id;
                    return (
                      <button
                        key={img.id}
                        onClick={() => setPendingImage(img)}
                        aria-pressed={isSelected}
                        aria-label={img.altText || "Image"}
                        style={{
                          position: "relative",
                          aspectRatio: "1",
                          padding: 0,
                          borderRadius:
                            "var(--p-border-radius-200, 8px)",
                          border: isSelected
                            ? "3px solid var(--p-color-text-interactive, #006fbb)"
                            : "2px solid var(--p-color-border-subdued, #e1e3e5)",
                          overflow: "hidden",
                          cursor: "pointer",
                          background:
                            "var(--p-color-bg-surface-secondary, #f1f2f3)",
                          transition:
                            "border-color 0.15s, box-shadow 0.15s",
                          boxShadow: isSelected
                            ? "0 0 0 2px rgba(0,111,187,0.2)"
                            : "none",
                        }}
                      >
                        <img
                          src={img.url}
                          alt={img.altText || ""}
                          loading="lazy"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                        {/* Selected checkmark overlay */}
                        {isSelected && (
                          <div
                            style={{
                              position: "absolute",
                              top: "6px",
                              right: "6px",
                              width: "22px",
                              height: "22px",
                              borderRadius: "50%",
                              background:
                                "var(--p-color-text-interactive, #006fbb)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#fff",
                              fontSize: "13px",
                              fontWeight: 700,
                            }}
                            aria-hidden="true"
                          >
                            ✓
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Load more */}
              {hasNextPage && !isLoadingImages && (
                <div
                  style={{
                    marginTop: "16px",
                    textAlign: "center",
                  }}
                >
                  <button
                    onClick={handleLoadMore}
                    style={{
                      padding: "8px 20px",
                      fontSize: "14px",
                      borderRadius:
                        "var(--p-border-radius-200, 8px)",
                      border:
                        "1px solid var(--p-color-border, #8c9196)",
                      background:
                        "var(--p-color-bg-surface, #fff)",
                      color:
                        "var(--p-color-text, #303030)",
                      cursor: "pointer",
                    }}
                  >
                    Load more
                  </button>
                </div>
              )}

              {/* Spinner while loading more (after initial) */}
              {isLoadingImages && images.length > 0 && (
                <div
                  style={{
                    marginTop: "16px",
                    textAlign: "center",
                    color:
                      "var(--p-color-text-secondary, #616161)",
                    fontSize: "13px",
                  }}
                >
                  Loading…
                </div>
              )}
            </div>
          )}

          {/* ── Tab: Upload from Device ── */}
          {tab === "upload" && (
            <div>
              {/* Drop / click zone */}
              <div
                onClick={() => !isUploadBusy && fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!isUploadBusy) fileInputRef.current?.click();
                  }
                }}
                tabIndex={isUploadBusy ? -1 : 0}
                role="button"
                aria-label="Click to choose an image file"
                style={{
                  border: `2px dashed var(--p-color-border, #8c9196)`,
                  borderRadius: "var(--p-border-radius-200, 8px)",
                  padding: "32px",
                  textAlign: "center",
                  cursor: isUploadBusy ? "not-allowed" : "pointer",
                  background:
                    "var(--p-color-bg-surface-secondary, #f9fafb)",
                  transition: "border-color 0.15s",
                  marginBottom: "16px",
                  opacity: isUploadBusy ? 0.6 : 1,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                  disabled={isUploadBusy}
                  aria-hidden="true"
                />
                <div
                  style={{
                    fontSize: "40px",
                    marginBottom: "8px",
                    opacity: 0.5,
                  }}
                >
                  📤
                </div>
                <p
                  style={{
                    margin: "0 0 4px",
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "var(--p-color-text, #303030)",
                  }}
                >
                  Click to choose a file
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: "12px",
                    color:
                      "var(--p-color-text-secondary, #616161)",
                  }}
                >
                  JPG, PNG, or WebP · max 10 MB
                </p>
              </div>

              {/* Validation error */}
              {uploadError && (
                <div
                  role="alert"
                  style={{
                    marginBottom: "16px",
                    padding: "10px 14px",
                    background:
                      "var(--p-color-bg-surface-critical-subdued, #fff4f4)",
                    borderRadius:
                      "var(--p-border-radius-200, 8px)",
                    color:
                      "var(--p-color-text-critical, #d82c0d)",
                    fontSize: "13px",
                  }}
                >
                  {uploadError}
                </div>
              )}

              {/* Preview */}
              {previewUrl && (
                <div style={{ marginBottom: "16px" }}>
                  <p
                    style={{
                      margin: "0 0 8px",
                      fontSize: "13px",
                      fontWeight: 600,
                      color:
                        "var(--p-color-text-secondary, #616161)",
                    }}
                  >
                    Preview
                  </p>
                  <div
                    style={{
                      position: "relative",
                      display: "inline-block",
                      borderRadius:
                        "var(--p-border-radius-200, 8px)",
                      overflow: "hidden",
                      border:
                        "1px solid var(--p-color-border-subdued, #e1e3e5)",
                    }}
                  >
                    <img
                      src={previewUrl}
                      alt="Upload preview"
                      style={{
                        display: "block",
                        maxWidth: "100%",
                        maxHeight: "260px",
                        objectFit: "contain",
                      }}
                    />
                  </div>
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "12px",
                      color:
                        "var(--p-color-text-secondary, #616161)",
                    }}
                  >
                    {uploadFile?.name} (
                    {((uploadFile?.size ?? 0) / 1024 / 1024).toFixed(2)}{" "}
                    MB)
                  </p>
                </div>
              )}

              {/* Upload progress indicator */}
              {isUploadBusy && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 14px",
                    background:
                      "var(--p-color-bg-surface-secondary, #f1f2f3)",
                    borderRadius:
                      "var(--p-border-radius-200, 8px)",
                    fontSize: "13px",
                    color:
                      "var(--p-color-text-secondary, #616161)",
                  }}
                >
                  <span
                    style={{
                      width: "16px",
                      height: "16px",
                      border:
                        "2px solid var(--p-color-border, #8c9196)",
                      borderTopColor: "var(--p-color-text-interactive, #006fbb)",
                      borderRadius: "50%",
                      display: "inline-block",
                      animation: "spin 0.8s linear infinite",
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  />
                  Uploading to Shopify Files…
                </div>
              )}

              {/* Upload button (only when a file is chosen and not yet uploading) */}
              {uploadFile && !isUploadBusy && (
                <button
                  onClick={handleUploadConfirm}
                  style={{
                    marginTop: "8px",
                    padding: "9px 20px",
                    fontSize: "14px",
                    fontWeight: 600,
                    borderRadius:
                      "var(--p-border-radius-200, 8px)",
                    border: "none",
                    background:
                      "var(--p-color-text-interactive, #006fbb)",
                    color: "#fff",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  Upload image
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            padding: "16px 24px",
            borderTop:
              "1px solid var(--p-color-border-subdued, #e1e3e5)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexShrink: 0,
            gap: "12px",
          }}
        >
          {/* Selected indicator */}
          <div
            style={{
              fontSize: "13px",
              color: "var(--p-color-text-secondary, #616161)",
              flex: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {pendingImage ? (
              <span>
                Selected:{" "}
                <strong>
                  {pendingImage.altText || pendingImage.id.split("/").pop()}
                </strong>
              </span>
            ) : (
              "No image selected"
            )}
          </div>

          <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
            <button
              onClick={onCancel}
              style={{
                padding: "8px 16px",
                fontSize: "14px",
                borderRadius:
                  "var(--p-border-radius-200, 8px)",
                border:
                  "1px solid var(--p-color-border, #8c9196)",
                background:
                  "var(--p-color-bg-surface, #fff)",
                color: "var(--p-color-text, #303030)",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={!pendingImage}
              style={{
                padding: "8px 16px",
                fontSize: "14px",
                fontWeight: 600,
                borderRadius:
                  "var(--p-border-radius-200, 8px)",
                border: "none",
                background: pendingImage
                  ? "var(--p-color-text-interactive, #006fbb)"
                  : "var(--p-color-bg-disabled, #c9cccf)",
                color: pendingImage ? "#fff" : "var(--p-color-text-disabled, #8c9196)",
                cursor: pendingImage ? "pointer" : "not-allowed",
                transition: "background 0.15s",
              }}
              aria-disabled={!pendingImage}
            >
              Confirm
            </button>
          </div>
        </div>
      </div>

      {/* Keyframe styles */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
