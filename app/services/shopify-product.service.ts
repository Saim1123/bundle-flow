/**
 * Fetches current product data from Shopify GraphQL.
 * Never duplicates product info in the DB — always fetch fresh.
 *
 * Pass the full `admin` object returned by `authenticate.admin()`,
 * NOT `admin.graphql` — the service calls `.graphql()` internally.
 */

type AdminContext = { graphql: (query: string, options?: any) => Promise<any> };

const PRODUCT_FIELDS = `
  id
  title
  handle
  status
  featuredImage {
    url
    altText
  }
  variants(first: 10) {
    edges {
      node {
        id
        title
        price
        sku
        availableForSale
        image {
          url
          altText
        }
      }
    }
  }
`;

export async function fetchProductsByIds(
  admin: AdminContext,
  productIds: string[],
): Promise<Map<string, any>> {
  if (productIds.length === 0) return new Map();

  const query = `#graphql
    query fetchProducts($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Product {
          ${PRODUCT_FIELDS}
        }
      }
    }
  `;

  const response = await admin.graphql(query, {
    variables: { ids: productIds },
  });
  const json = await response.json();
  const nodes = json?.data?.nodes ?? [];

  const map = new Map<string, any>();
  for (const node of nodes) {
    if (node?.id) map.set(node.id, node);
  }
  return map;
}

export async function fetchVariantsByIds(
  admin: AdminContext,
  variantIds: string[],
): Promise<Map<string, any>> {
  if (variantIds.length === 0) return new Map();

  const query = `#graphql
    query fetchVariants($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on ProductVariant {
          id
          title
          price
          sku
          availableForSale
          image {
            url
            altText
          }
          product {
            id
            title
            handle
            featuredImage {
              url
              altText
            }
          }
        }
      }
    }
  `;

  const response = await admin.graphql(query, {
    variables: { ids: variantIds },
  });
  const json = await response.json();
  const nodes = json?.data?.nodes ?? [];

  const map = new Map<string, any>();
  for (const node of nodes) {
    if (node?.id) map.set(node.id, node);
  }
  return map;
}

export async function fetchCollectionsByIds(
  admin: AdminContext,
  collectionIds: string[],
): Promise<Map<string, any>> {
  if (collectionIds.length === 0) return new Map();

  const query = `#graphql
    query fetchCollections($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Collection {
          id
          title
          handle
          image {
            url
            altText
          }
        }
      }
    }
  `;

  const response = await admin.graphql(query, {
    variables: { ids: collectionIds },
  });
  const json = await response.json();
  const nodes = json?.data?.nodes ?? [];

  const map = new Map<string, any>();
  for (const node of nodes) {
    if (node?.id) map.set(node.id, node);
  }
  return map;
}
