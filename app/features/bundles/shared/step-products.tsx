import { useAppBridge } from "@shopify/app-bridge-react";

import type { SelectedProduct, BundleType } from "~/types";

interface StepProductsProps {
  bundleType: BundleType;
  products: SelectedProduct[];
  onChange: (products: SelectedProduct[]) => void;
}

export function StepProducts({
  bundleType,
  products,
  onChange,
}: StepProductsProps) {
  const shopify = useAppBridge();

  async function openResourcePicker() {
    const selection = await shopify.resourcePicker({
      type: "product",
      action: "select",
      multiple: true,
      selectionIds: products.map((p) => ({
        id: p.id,
        variants: p.selectedVariantId
          ? [{ id: p.selectedVariantId }]
          : undefined,
      })),
    });

    if (selection) {
      const selected: SelectedProduct[] = selection.map((item: any) => {
        const firstVariant = item.variants?.[0];
        return {
          id: item.id,
          title: item.title,
          handle: item.handle,
          featuredImage: item.images?.[0] ?? null,
          variants: (item.variants ?? []).map((v: any) => ({
            id: v.id,
            title: v.title,
            price: v.price,
            sku: v.sku ?? null,
            availableForSale: v.availableForSale ?? true,
            image: v.image ?? null,
          })),
          selectedVariantId: firstVariant?.id,
          quantity: 1,
          isReward: false,
        };
      });
      onChange(selected);
    }
  }

  function removeProduct(productId: string) {
    onChange(products.filter((p) => p.id !== productId));
  }

  function updateQuantity(productId: string, quantity: number) {
    onChange(
      products.map((p) =>
        p.id === productId ? { ...p, quantity: Math.max(1, quantity) } : p,
      ),
    );
  }

  function toggleReward(productId: string) {
    onChange(
      products.map((p) =>
        p.id === productId ? { ...p, isReward: !p.isReward } : p,
      ),
    );
  }

  const showRewardToggle = bundleType === "BUY_X_GET_Y";

  return (
    <s-section heading="Select Products">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          Use the product picker to select which products to include in this
          bundle. Product data is always fetched live from Shopify.
        </s-paragraph>

        <s-button onClick={openResourcePicker}>
          {products.length > 0 ? "Edit Products" : "Browse Products"}
        </s-button>


        <s-table>
          <s-table-header>
            <s-table-row>
              <s-table-cell>Product</s-table-cell>
              <s-table-cell>Quantity</s-table-cell>
              {showRewardToggle && <s-table-cell>Reward</s-table-cell>}
              <s-table-cell>Actions</s-table-cell>
            </s-table-row>
          </s-table-header>

          <s-table-body>
            {products.map((product) => (
              <s-table-row key={product.id}>
                <s-table-cell>
                  <s-stack direction="inline" gap="base" alignContent="center">
                    {product.featuredImage?.originalSrc && (
                      <s-thumbnail
                        src={product.featuredImage.originalSrc}
                        alt={product.title}
                        size="small"
                      />
                    )}

                    <s-stack direction="block" gap="none">
                      <s-text>{product.title}</s-text>
                      <s-text color="subdued">
                        #{product.id.split("/").pop()}
                      </s-text>
                    </s-stack>
                  </s-stack>
                </s-table-cell>

                <s-table-cell>
                  <s-number-field
                    min={1}
                    value={String(product.quantity)}
                    onInput={(e: any) =>
                      updateQuantity(
                        product.id,
                        parseInt(e.target.value, 10) || 1
                      )
                    }
                  />
                </s-table-cell>

                {showRewardToggle && (
                  <s-table-cell>
                    <s-checkbox
                      checked={product.isReward}
                      onChange={() => toggleReward(product.id)}
                    />
                  </s-table-cell>
                )}

                <s-table-cell>
                  <s-button
                    tone="critical"
                    variant="tertiary"
                    onClick={() => removeProduct(product.id)}
                  >
                    Remove
                  </s-button>
                </s-table-cell>
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>

        {products.length === 0 && (
          <s-box
            padding="base"
            borderWidth="base"
            borderRadius="base"
            background="subdued"
          >
            <s-text color="subdued">
              No products selected. Click &quot;Browse Products&quot; to get
              started.
            </s-text>
          </s-box>
        )}
      </s-stack>
    </s-section>
  );
}
