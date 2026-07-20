import { useState, useEffect, useRef, useCallback } from "react";
import { useFetcher } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";

export interface BundleImage {
  id: string;
  url: string;
  altText: string;
}

interface BundleImageModalProps {
  open: boolean;
  selectedImage: BundleImage | null;
  onConfirm: (image: BundleImage) => void;
  onCancel: () => void;
}

type Tab = "shopify" | "upload";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function BundleImageModal({
  open,
  selectedImage,
  onConfirm,
  onCancel,
}: BundleImageModalProps) {
  const shopify = useAppBridge();

  const [tab, setTab] = useState<Tab>("shopify");

  const [images, setImages] = useState<BundleImage[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [imagesError, setImagesError] = useState<string | null>(null);

  const [pendingImage, setPendingImage] = useState<BundleImage | null>(selectedImage);

  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isResetRef = useRef(true);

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
    isResetRef.current = true;
    loadImages("", null);
  }, [open]);

  const loadImages = useCallback(
    (query: string, afterCursor: string | null) => {
      setIsLoadingImages(true);
      setImagesError(null);
      const params = new URLSearchParams({ query });
      if (afterCursor) params.set("cursor", afterCursor);
      imagesFetcher.load(`/app/images?${params.toString()}`);
    },
    [],
  );

  useEffect(() => {
    if (imagesFetcher.state !== "idle" || !imagesFetcher.data) return;
    setIsLoadingImages(false);

    if (imagesFetcher.data.error) {
      setImagesError(imagesFetcher.data.error);
      return;
    }

    const incoming = imagesFetcher.data.images ?? [];
    const pageInfo = imagesFetcher.data.pageInfo;

    if (isResetRef.current) {
      setImages(incoming);
    } else {
      setImages((prev) => [...prev, ...incoming]);
    }

    setHasNextPage(pageInfo?.hasNextPage ?? false);
    setCursor(pageInfo?.endCursor ?? null);
  }, [imagesFetcher.state, imagesFetcher.data]);

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setImages([]);
      setCursor(null);
      isResetRef.current = true;
      loadImages(value, null);
    }, 400);
  }

  function handleLoadMore() {
    if (!hasNextPage || isLoadingImages) return;
    isResetRef.current = false;
    loadImages(searchQuery, cursor);
  }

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
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleUpload() {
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

  useEffect(() => {
    if (uploadFetcher.state !== "idle" || !uploadFetcher.data) return;
    setIsUploading(false);

    if (uploadFetcher.data.error) {
      setUploadError(uploadFetcher.data.error);
      shopify.toast.show(uploadFetcher.data.error, { isError: true });
      return;
    }

    if (uploadFetcher.data.success && uploadFetcher.data.file) {
      const uploaded = uploadFetcher.data.file;
      shopify.toast.show("Image uploaded successfully!");
      setImages((prev) => [uploaded, ...prev]);
      setPendingImage(uploaded);
      setTab("shopify");
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setUploadFile(null);
    }
  }, [uploadFetcher.state, uploadFetcher.data]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleConfirm() {
    if (pendingImage) onConfirm(pendingImage);
  }

  if (!open) return null;

  const isUploadBusy = isUploading || uploadFetcher.state !== "idle";

  return (
    <>
      <div
        onClick={onCancel}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 9998,
        }}
      />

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
          width: "min(92vw, 780px)",
          maxHeight: "88vh",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "20px 24px 0",
            borderBottom: "1px solid var(--p-color-border-subdued, #e1e3e5)",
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

          <s-stack direction="inline" gap="none">
            <s-button
              variant={tab === "shopify" ? "primary" : "tertiary"}
              onClick={() => setTab("shopify")}
            >
              Shopify Images
            </s-button>
            <s-button
              variant={tab === "upload" ? "primary" : "tertiary"}
              onClick={() => setTab("upload")}
            >
              Upload from Device
            </s-button>
          </s-stack>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>

          {tab === "shopify" && (
            <s-stack direction="block" gap="base">

              <s-search-field
                label="Search images"
                label-accessibility-visibility="exclusive"
                placeholder="Search by filename…"
                value={searchQuery}
                onInput={(e: any) => handleSearchChange(e.target.value)}
              />

              {imagesError && (
                <s-banner tone="critical">{imagesError}</s-banner>
              )}

              {isLoadingImages && images.length === 0 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "48px 0",
                  }}
                >
                  <svg
                    viewBox="0 0 44 44"
                    xmlns="http://www.w3.org/2000/svg"
                    role="status"
                    aria-label="Loading images"
                    style={{
                      width: "44px",
                      height: "44px",
                      animation: "bundle-image-spin 0.7s linear infinite",
                    }}
                  >
                    <path
                      d="M15.542 1.487A21.507 21.507 0 00.5 22c0 11.874 9.626 21.5 21.5 21.5 9.847 0 18.364-6.675 20.809-16.072a1.5 1.5 0 00-2.904-.756C37.803 34.755 30.473 40.5 22 40.5 11.783 40.5 3.5 32.217 3.5 22c0-8.137 5.3-15.247 13.084-17.569a1.5 1.5 0 10-.042-2.944z"
                      fill="var(--p-color-text-interactive, #005bd3)"
                    />
                    <style>{`
                      @keyframes bundle-image-spin {
                        to { transform: rotate(360deg); }
                      }
                    `}</style>
                  </svg>
                </div>
              )}

              {!isLoadingImages && images.length === 0 && !imagesError && (
                <s-box padding="base" borderRadius="base" background="subdued" borderWidth="base">
                  <s-stack direction="block" gap="base">
                    <s-text tone="neutral">
                      {searchQuery ? "No images found" : "No images in your store"}
                    </s-text>
                    <s-text tone="neutral">
                      {searchQuery
                        ? "Try a different search term, or switch to Upload from Device to add a new image."
                        : "Switch to \"Upload from Device\" to add your first image."}
                    </s-text>
                  </s-stack>
                </s-box>
              )}

              {images.length > 0 && (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
                      gap: "var(--p-space-300, 12px)",
                    }}
                  >
                    {images.map((img) => {
                      const isSelected = pendingImage?.id === img.id;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setPendingImage(img)}
                          aria-pressed={isSelected}
                          aria-label={img.altText || "Select image"}
                          style={{
                            all: "unset",
                            display: "block",
                            position: "relative",
                            aspectRatio: "1",
                            borderRadius: "var(--p-border-radius-200, 8px)",
                            border: isSelected
                              ? "3px solid var(--p-color-border-interactive-active, #005bd3)"
                              : "2px solid var(--p-color-border-subdued, #e1e3e5)",
                            overflow: "hidden",
                            cursor: "pointer",
                            background: "var(--p-color-bg-surface-secondary, #f1f2f3)",
                            transition: "border-color 0.15s",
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
                          {isSelected && (
                            <div
                              aria-hidden="true"
                              style={{
                                position: "absolute",
                                top: "6px",
                                right: "6px",
                                width: "22px",
                                height: "22px",
                                borderRadius: "50%",
                                background: "var(--p-color-bg-fill-interactive, #005bd3)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#fff",
                                fontSize: "13px",
                                fontWeight: 700,
                              }}
                            >
                              ✓
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {hasNextPage && (
                    <s-stack direction="inline" gap="base">
                      <s-button
                        variant="secondary"
                        disabled={isLoadingImages}
                        onClick={handleLoadMore}
                      >
                        {isLoadingImages ? "Loading…" : "Load more"}
                      </s-button>
                    </s-stack>
                  )}
                </>
              )}

            </s-stack>
          )}

          {tab === "upload" && (
            <s-stack direction="block" gap="base">

              <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
                <s-stack direction="block" gap="base">
                  <s-text tone="neutral">
                    JPG, PNG, or WebP · max 10 MB
                  </s-text>
                  <s-button
                    variant="secondary"
                    disabled={isUploadBusy}
                    onClick={() => !isUploadBusy && fileInputRef.current?.click()}
                  >
                    Choose file
                  </s-button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                    disabled={isUploadBusy}
                    aria-hidden="true"
                  />
                </s-stack>
              </s-box>

              {uploadError && (
                <s-banner tone="critical">{uploadError}</s-banner>
              )}

              {isUploadBusy && (
                <s-banner tone="info">Uploading image to Shopify Files…</s-banner>
              )}

              {previewUrl && uploadFile && (
                <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
                  <s-stack direction="block" gap="base">
                    <s-text tone="neutral">Preview</s-text>
                    <div
                      style={{
                        borderRadius: "var(--p-border-radius-200, 8px)",
                        overflow: "hidden",
                        display: "inline-block",
                        border: "1px solid var(--p-color-border-subdued, #e1e3e5)",
                      }}
                    >
                      <img
                        src={previewUrl}
                        alt="Upload preview"
                        style={{
                          display: "block",
                          maxWidth: "100%",
                          maxHeight: "240px",
                          objectFit: "contain",
                        }}
                      />
                    </div>
                    <s-text tone="neutral">
                      {uploadFile.name} — {(uploadFile.size / 1024 / 1024).toFixed(2)} MB
                    </s-text>
                  </s-stack>
                </s-box>
              )}

              {uploadFile && !isUploadBusy && (
                <s-button variant="primary" onClick={handleUpload}>
                  Upload image
                </s-button>
              )}

            </s-stack>
          )}

        </div>

        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid var(--p-color-border-subdued, #e1e3e5)",
            flexShrink: 0,
          }}
        >
          <s-stack direction="inline" gap="base">
            <div style={{ flex: 1, minWidth: 0 }}>
              <s-text tone="neutral">
                {pendingImage
                  ? `Selected: ${pendingImage.altText || pendingImage.id.split("/").pop()}`
                  : "No image selected"}
              </s-text>
            </div>
            <s-button onClick={onCancel}>Cancel</s-button>
            <s-button
              variant="primary"
              disabled={!pendingImage}
              onClick={handleConfirm}
            >
              Confirm
            </s-button>
          </s-stack>
        </div>
      </div>
    </>
  );
}
